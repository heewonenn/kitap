using Kitap;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.Data.SqlClient;
using System.Security.Claims;
using System.Threading.RateLimiting;

var builder = WebApplication.CreateBuilder(new WebApplicationOptions { Args = args, WebRootPath = Path.Combine(AppContext.BaseDirectory, "wwwroot") });
builder.Services.AddSingleton<Database>();
builder.Services.AddScoped<Circulation>();
builder.Services.AddHostedService<HoldTimer>();
builder.Services.AddSingleton<PasswordHasher<string>>();
builder.Services.AddAuthentication(CookieAuthenticationDefaults.AuthenticationScheme).AddCookie(o =>
{
    o.Cookie.Name = "kitap.session"; o.Cookie.HttpOnly = true; o.Cookie.SameSite = SameSiteMode.Strict;
    o.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
    o.ExpireTimeSpan = TimeSpan.FromHours(8); o.SlidingExpiration = false;
    o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = 401; return Task.CompletedTask; };
    o.Events.OnRedirectToAccessDenied = c => { c.Response.StatusCode = 403; return Task.CompletedTask; };
    o.Events.OnValidatePrincipal = async context =>
    {
        var db = context.HttpContext.RequestServices.GetRequiredService<Database>();
        await using var c = await db.Open();
        var count = await Database.Scalar(c, "SELECT COUNT(*) FROM Users WHERE Id=@id AND Active=1 AND SecurityStamp=@stamp", null, ("id", context.Principal!.FindFirstValue(ClaimTypes.NameIdentifier)), ("stamp", context.Principal!.FindFirstValue("stamp")));
        if (count == 0) context.RejectPrincipal();
    };
});
builder.Services.AddAuthorization();
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddPolicy("login", context => RateLimitPartition.GetFixedWindowLimiter(context.Connection.RemoteIpAddress?.ToString() ?? "local", _ => new FixedWindowRateLimiterOptions { PermitLimit = 12, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});
var app = builder.Build();
var demo = app.Environment.IsDevelopment() && app.Configuration.GetValue<bool>("Demo:Enabled");
if (args.Contains("--initialize")) { await Seed.Initialize(app.Services, demo); return; }
app.Use(async (context, next) =>
{
    context.Response.Headers["X-Content-Type-Options"] = "nosniff";
    context.Response.Headers["Referrer-Policy"] = "same-origin";
    context.Response.Headers["Content-Security-Policy"] = "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; connect-src 'self' blob:; frame-ancestors 'none'; base-uri 'self'; form-action 'self'";
    if (context.Request.Path.StartsWithSegments("/api")) context.Response.Headers.CacheControl = "no-store";
    try
    {
        // A non-simple request header + no CORS prevents cross-origin form/fetch CSRF.
        if (context.Request.Path.StartsWithSegments("/api") && !HttpMethods.IsGet(context.Request.Method) && context.Request.Headers["X-Kitap-Request"] != "1") throw new ApiError(403, "CSRF_REJECTED");
        await next();
    }
    catch (ApiError e) { context.Response.StatusCode = e.Status; await context.Response.WriteAsJsonAsync(new { status = e.Status, code = e.Code, traceId = context.TraceIdentifier }); }
    catch (SqlException e) { app.Logger.LogError(e, "Database operation failed {Trace}", context.TraceIdentifier); context.Response.StatusCode = 503; await context.Response.WriteAsJsonAsync(new { code = "DATABASE_UNAVAILABLE", traceId = context.TraceIdentifier }); }
    catch (BadHttpRequestException) { context.Response.StatusCode = 400; await context.Response.WriteAsJsonAsync(new { code = "INVALID_INPUT", traceId = context.TraceIdentifier }); }
    catch (Exception e) { app.Logger.LogError(e, "Request failed {Trace}", context.TraceIdentifier); context.Response.StatusCode = 500; await context.Response.WriteAsJsonAsync(new { code = "INTERNAL_ERROR", traceId = context.TraceIdentifier }); }
});
app.UseDefaultFiles(); app.UseStaticFiles(); app.UseRateLimiter(); app.UseAuthentication(); app.UseAuthorization();
int UserId(ClaimsPrincipal p) => int.Parse(p.FindFirstValue(ClaimTypes.NameIdentifier)!);
int Org(ClaimsPrincipal p) => int.Parse(p.FindFirstValue("org")!);
bool Staff(ClaimsPrincipal p) => p.IsInRole("admin") || p.IsInRole("librarian");
void RequireStaff(ClaimsPrincipal p) { if (!Staff(p)) throw new ApiError(403, "FORBIDDEN"); }
void RequireAdmin(ClaimsPrincipal p) { if (!p.IsInRole("admin")) throw new ApiError(403, "FORBIDDEN"); }
Guid Key(HttpRequest r) => Guid.TryParse(r.Headers["Idempotency-Key"], out var key) ? key : throw new ApiError(400, "REQUEST_ID_REQUIRED");
async Task SignIn(HttpContext ctx, Dictionary<string, object?> u)
{
    var claims = new[] { new Claim(ClaimTypes.NameIdentifier, u["id"]!.ToString()!), new Claim(ClaimTypes.Name, (string)u["name"]!), new Claim(ClaimTypes.Role, (string)u["role"]!), new Claim("org", u["organizationId"]!.ToString()!), new Claim("stamp", u["securityStamp"]!.ToString()!) };
    await ctx.SignInAsync(CookieAuthenticationDefaults.AuthenticationScheme, new ClaimsPrincipal(new ClaimsIdentity(claims, CookieAuthenticationDefaults.AuthenticationScheme)));
}
app.MapGet("/api/config", () => new { demo, version = "0.1.0", assistant = "catalog", photoRecognition = false });
app.MapGet("/api/organizations", async (Database db) => { await using var c = await db.Open(); return await Database.Rows(c, "SELECT Id,Name FROM Organizations ORDER BY Id"); });
app.MapPost("/api/auth/login", async (Login input, HttpContext ctx, Database db, PasswordHasher<string> hasher) =>
{
    if (string.IsNullOrWhiteSpace(input.Email) || input.Email.Length > 180 || input.Password.Length > 256) throw new ApiError(400, "INVALID_INPUT");
    await using var c = await db.Open();
    var rows = await Database.Rows(c, "SELECT * FROM Users WHERE OrganizationId=@org AND Email=@email AND Active=1", null, ("org", input.OrganizationId), ("email", input.Email.Trim().ToLowerInvariant()));
    if (rows.Count == 0 || hasher.VerifyHashedPassword(input.Email, (string)rows[0]["passwordHash"]!, input.Password) == PasswordVerificationResult.Failed) throw new ApiError(401, "INVALID_CREDENTIALS");
    await SignIn(ctx, rows[0]); return Results.Ok(new { success = true });
}).RequireRateLimiting("login");
if (demo) app.MapPost("/api/auth/demo", async (DemoLogin input, HttpContext ctx, Database db) =>
{
    if (!new[] { "reader", "librarian", "admin" }.Contains(input.Role)) throw new ApiError(400, "INVALID_INPUT");
    await using var c = await db.Open(); var rows = await Database.Rows(c, "SELECT TOP 1 * FROM Users WHERE OrganizationId=@org AND Email=@email AND Active=1", null, ("org", input.OrganizationId), ("email", $"{input.Role}@demo.kitap"));
    if (rows.Count == 0) throw new ApiError(404, "NOT_FOUND"); await SignIn(ctx, rows[0]); return Results.Ok(new { success = true });
}).RequireRateLimiting("login");
app.MapPost("/api/auth/logout", async (HttpContext ctx) => { await ctx.SignOutAsync(); return Results.Ok(new { success = true }); });
var api = app.MapGroup("/api").RequireAuthorization();
api.MapGet("/me", async (ClaimsPrincipal p, Database db) => { await using var c = await db.Open(); return (await Database.Rows(c, "SELECT u.Id,u.Name,u.Email,u.Role,u.OrganizationId,o.Name Organization,o.LoanDays,o.HoldHours FROM Users u JOIN Organizations o ON o.Id=u.OrganizationId WHERE u.Id=@id", null, ("id", UserId(p))))[0]; });
api.MapGet("/books", async (ClaimsPrincipal p, Database db) =>
{
    await using var c = await db.Open(); return await Database.Rows(c, "SELECT b.*, (SELECT COUNT(*) FROM Copies WHERE BookId=b.Id AND State='available') Available,(SELECT COUNT(*) FROM Copies WHERE BookId=b.Id AND State<>'withdrawn') Total,(SELECT COUNT(*) FROM Reservations WHERE BookId=b.Id AND State='waiting') QueueCount,CAST(CASE WHEN EXISTS(SELECT 1 FROM Favorites WHERE BookId=b.Id AND UserId=@user) THEN 1 ELSE 0 END AS bit) Favorite FROM Books b WHERE b.OrganizationId=@org AND b.Archived=0 ORDER BY b.Id", null, ("org", Org(p)), ("user", UserId(p)));
});
api.MapGet("/books/{id:int}/copies", async (int id, ClaimsPrincipal p, Database db) => { await using var c = await db.Open(); return await Database.Rows(c, "SELECT Id,BookId,InventoryNumber,Location,State FROM Copies WHERE BookId=@book AND OrganizationId=@org ORDER BY Id", null, ("book", id), ("org", Org(p))); });
api.MapPost("/books/{id:int}/favorite", async (int id, Favorite input, ClaimsPrincipal p, Database db) =>
{
    await using var c = await db.Open(); if (await Database.Scalar(c, "SELECT COUNT(*) FROM Books WHERE Id=@book AND OrganizationId=@org", null, ("book", id), ("org", Org(p))) == 0) throw new ApiError(404, "NOT_FOUND");
    if (input.Enabled) await Database.Exec(c, "IF NOT EXISTS(SELECT 1 FROM Favorites WITH(UPDLOCK,HOLDLOCK) WHERE UserId=@user AND BookId=@book) INSERT Favorites VALUES(@user,@book)", null, ("user", UserId(p)), ("book", id));
    else await Database.Exec(c, "DELETE Favorites WHERE UserId=@user AND BookId=@book", null, ("user", UserId(p)), ("book", id)); return Results.Ok(new { success = true });
});
api.MapGet("/me/activity", async (ClaimsPrincipal p, Database db) =>
{
    await using var c = await db.Open(); var org = Org(p); var user = UserId(p);
    var loans = await Database.Rows(c, "SELECT l.*,b.Title,b.Author,b.Cover,b.Id BookId,c.InventoryNumber,c.Location FROM Loans l JOIN Copies c ON c.Id=l.CopyId JOIN Books b ON b.Id=c.BookId WHERE l.UserId=@user AND l.OrganizationId=@org ORDER BY l.Id DESC", null, ("user", user), ("org", org));
    var reservations = await Database.Rows(c, "SELECT r.*,b.Title,b.Author,b.Cover,c.Location,(SELECT COUNT(*) FROM Reservations q WHERE q.BookId=r.BookId AND q.State='waiting' AND (q.RequestedAt<r.RequestedAt OR (q.RequestedAt=r.RequestedAt AND q.Id<=r.Id))) QueuePosition FROM Reservations r JOIN Books b ON b.Id=r.BookId LEFT JOIN Copies c ON c.Id=r.CopyId WHERE r.UserId=@user AND r.OrganizationId=@org ORDER BY r.Id DESC", null, ("user", user), ("org", org));
    var notifications = await Database.Rows(c, "SELECT n.*,b.Title FROM Notifications n LEFT JOIN Books b ON b.Id=n.BookId WHERE n.UserId=@user ORDER BY n.Id DESC", null, ("user", user)); return new { loans, reservations, notifications };
});
api.MapPost("/notifications/read", async (ClaimsPrincipal p, Database db) => { await using var c = await db.Open(); await Database.Exec(c, "UPDATE Notifications SET Seen=1 WHERE UserId=@id", null, ("id", UserId(p))); return Results.Ok(new { success = true }); });
api.MapPost("/reservations", async (ReservationInput input, ClaimsPrincipal p, HttpRequest r, Circulation service) => Results.Content(await service.Mutate(Org(p), UserId(p), Key(r), "reserve", input.BookId), "application/json"));
api.MapPost("/reservations/{id:int}/cancel", async (int id, ClaimsPrincipal p, HttpRequest r, Circulation service) => Results.Content(await service.Mutate(Org(p), UserId(p), Key(r), "cancel", id), "application/json"));
api.MapGet("/staff", async (ClaimsPrincipal p, Database db) =>
{
    RequireStaff(p); await using var c = await db.Open(); var org = Org(p);
    var readers = await Database.Rows(c, "SELECT Id,Name,Email,Role,Active FROM Users WHERE OrganizationId=@org ORDER BY Name", null, ("org", org));
    var copies = await Database.Rows(c, "SELECT c.*,b.Title FROM Copies c JOIN Books b ON b.Id=c.BookId WHERE c.OrganizationId=@org AND b.Archived=0 ORDER BY c.Id", null, ("org", org));
    var loans = await Database.Rows(c, "SELECT l.*,b.Title,u.Name Reader,c.InventoryNumber FROM Loans l JOIN Users u ON u.Id=l.UserId JOIN Copies c ON c.Id=l.CopyId JOIN Books b ON b.Id=c.BookId WHERE l.OrganizationId=@org AND l.ReturnedAt IS NULL ORDER BY l.DueAt", null, ("org", org));
    var reservations = await Database.Rows(c, "SELECT r.*,b.Title,u.Name Reader FROM Reservations r JOIN Users u ON u.Id=r.UserId JOIN Books b ON b.Id=r.BookId WHERE r.OrganizationId=@org AND r.Active=1 ORDER BY r.RequestedAt,r.Id", null, ("org", org)); return new { readers, copies, loans, reservations };
});
api.MapPost("/loans", async (LoanInput input, ClaimsPrincipal p, HttpRequest r, Circulation service) => { RequireStaff(p); return Results.Content(await service.Mutate(Org(p), UserId(p), Key(r), "loan", input.CopyId, input.UserId), "application/json"); });
api.MapPost("/loans/{id:int}/return", async (int id, ClaimsPrincipal p, HttpRequest r, Circulation service) => { RequireStaff(p); return Results.Content(await service.Mutate(Org(p), UserId(p), Key(r), "return", id), "application/json"); });
api.MapPost("/books", async (BookInput input, ClaimsPrincipal p, Database db) =>
{
    RequireStaff(p); input.Validate(); await using var c = await db.Open(); await using var tx = (SqlTransaction)await c.BeginTransactionAsync();
    var id = await Database.Scalar(c, "INSERT Books(OrganizationId,Title,Author,Isbn,Category,Language,Description,Cover,PublishedYear) OUTPUT INSERTED.Id VALUES(@org,@title,@author,@isbn,@category,@language,@description,@cover,@year)", tx, ("org", Org(p)), ("title", input.Title.Trim()), ("author", input.Author.Trim()), ("isbn", input.Isbn), ("category", input.Category), ("language", input.Language), ("description", input.Description), ("cover", input.Cover), ("year", input.PublishedYear));
    for (var i = 0; i < input.Copies; i++) await Database.Exec(c, "INSERT Copies(OrganizationId,BookId,InventoryNumber,Location) VALUES(@org,@book,@number,@location)", tx, ("org", Org(p)), ("book", id), ("number", $"K-{id:D4}-{i + 1:D2}"), ("location", input.Location));
    await tx.CommitAsync(); return Results.Ok(new { id });
});
api.MapPost("/admin/users", async (NewUser input, ClaimsPrincipal p, Database db, PasswordHasher<string> hasher) =>
{
    RequireAdmin(p); if (input.Name.Length < 2 || input.Name.Length > 160 || input.Email.Length > 180 || !input.Email.Contains('@') || input.Password.Length < 12 || input.Password.Length > 256 || !new[] { "reader", "librarian", "admin" }.Contains(input.Role)) throw new ApiError(400, "INVALID_INPUT");
    await using var c = await db.Open(); if (await Database.Scalar(c, "SELECT COUNT(*) FROM Users WHERE OrganizationId=@org AND Email=@email", null, ("org", Org(p)), ("email", input.Email.Trim())) > 0) throw new ApiError(409, "EMAIL_EXISTS");
    await Database.Exec(c, "INSERT Users(OrganizationId,Name,Email,PasswordHash,Role) VALUES(@org,@name,@email,@hash,@role)", null, ("org", Org(p)), ("name", input.Name.Trim()), ("email", input.Email.Trim().ToLowerInvariant()), ("hash", hasher.HashPassword(input.Email, input.Password)), ("role", input.Role)); return Results.Ok(new { success = true });
});
api.MapPost("/admin/settings", async (Settings input, ClaimsPrincipal p, Database db) => { RequireAdmin(p); if (input.LoanDays is < 1 or > 90 || input.HoldHours is < 1 or > 168) throw new ApiError(400, "INVALID_INPUT"); await using var c = await db.Open(); await Database.Exec(c, "UPDATE Organizations SET LoanDays=@days,HoldHours=@hours WHERE Id=@org", null, ("days", input.LoanDays), ("hours", input.HoldHours), ("org", Org(p))); return Results.Ok(new { success = true }); });
api.MapPost("/admin/users/{id:int}", async (int id, UserUpdate input, ClaimsPrincipal p, Database db, PasswordHasher<string> hasher) =>
{
    RequireAdmin(p); if (id == UserId(p)) throw new ApiError(409, "SELF_CHANGE_BLOCKED");
    if (!new[] { "reader", "librarian", "admin" }.Contains(input.Role) || (!string.IsNullOrEmpty(input.Password) && (input.Password.Length < 12 || input.Password.Length > 256))) throw new ApiError(400, "INVALID_INPUT");
    await using var c = await db.Open(); await using var tx = (SqlTransaction)await c.BeginTransactionAsync();
    await Database.Scalar(c, "SELECT COUNT(*) FROM Organizations WITH(UPDLOCK,HOLDLOCK) WHERE Id=@org", tx, ("org", Org(p)));
    if (await Database.Scalar(c, "SELECT COUNT(*) FROM Users WHERE Id=@actor AND Role='admin' AND Active=1", tx, ("actor", UserId(p))) == 0) throw new ApiError(403, "FORBIDDEN");
    var users = await Database.Rows(c, "SELECT Id,Email FROM Users WHERE Id=@id AND OrganizationId=@org", tx, ("id", id), ("org", Org(p))); if (users.Count == 0) throw new ApiError(404, "NOT_FOUND");
    await Database.Exec(c, "UPDATE Users SET Role=@role,Active=@active,SecurityStamp=NEWID(),PasswordHash=COALESCE(@hash,PasswordHash) WHERE Id=@id AND OrganizationId=@org; INSERT Audit(OrganizationId,UserId,Action,EntityId) VALUES(@org,@actor,'update-user',@id)", tx, ("role", input.Role), ("active", input.Active), ("hash", string.IsNullOrEmpty(input.Password) ? null : hasher.HashPassword((string)users[0]["email"]!, input.Password)), ("id", id), ("org", Org(p)), ("actor", UserId(p))); await tx.CommitAsync(); return Results.Ok(new { success = true });
});
api.MapPost("/books/{id:int}/edit", async (int id, BookInput input, ClaimsPrincipal p, Database db) =>
{
    RequireStaff(p); input.Validate(); await using var c = await db.Open(); var changed = await Database.Exec(c, "UPDATE Books SET Title=@title,Author=@author,Category=@category,Language=@language,Description=@description,PublishedYear=@year WHERE Id=@id AND OrganizationId=@org", null, ("title", input.Title), ("author", input.Author), ("category", input.Category), ("language", input.Language), ("description", input.Description), ("year", input.PublishedYear), ("id", id), ("org", Org(p))); if (changed == 0) throw new ApiError(404, "NOT_FOUND"); return Results.Ok(new { success = true });
});
api.MapPost("/books/{id:int}/archive", async (int id, ClaimsPrincipal p, Database db) =>
{
    RequireStaff(p); await using var c = await db.Open(); await using var tx = (SqlTransaction)await c.BeginTransactionAsync(); await Circulation.LockBook(c, tx, Org(p), id);
    if (await Database.Scalar(c, "SELECT (SELECT COUNT(*) FROM Reservations WHERE BookId=@id AND Active=1)+(SELECT COUNT(*) FROM Loans l JOIN Copies c ON c.Id=l.CopyId WHERE c.BookId=@id AND l.ReturnedAt IS NULL)", tx, ("id", id)) > 0) throw new ApiError(409, "BOOK_IN_USE");
    await Database.Exec(c, "UPDATE Books SET Archived=1 WHERE Id=@id AND OrganizationId=@org", tx, ("id", id), ("org", Org(p))); await tx.CommitAsync(); return Results.Ok(new { success = true });
});
api.MapGet("/{**path}", () => Results.NotFound(new { code = "NOT_FOUND" }));
app.MapGet("/health", async (Database db) => { await using var c = await db.Open(); await Database.Scalar(c, "SELECT 1"); return Results.Ok(new { status = "healthy" }); });
app.MapFallbackToFile("index.html");
app.Run();

record Login(string Email, string Password, int OrganizationId);
record DemoLogin(string Role, int OrganizationId);
record Favorite(bool Enabled);
record ReservationInput(int BookId);
record LoanInput(int CopyId, int UserId);
record NewUser(string Name, string Email, string Password, string Role);
record Settings(int LoanDays, int HoldHours);
record UserUpdate(string Role, bool Active, string? Password);
record BookInput(string Title, string Author, string? Isbn, string Category, string Language, string Description, string Cover, int PublishedYear, int Copies, string Location)
{
    public void Validate() { if (string.IsNullOrWhiteSpace(Title) || Title.Length > 200 || string.IsNullOrWhiteSpace(Author) || Author.Length > 180 || Category.Length > 80 || Description.Length > 3000 || Location.Length > 180 || Copies is < 1 or > 30 || PublishedYear is < 1000 or > 2100 || !new[] { "kk", "ru", "en" }.Contains(Language) || !new[] { "lavender", "rose", "green", "blue", "amber", "ink" }.Contains(Cover)) throw new ApiError(400, "INVALID_INPUT"); }
}

