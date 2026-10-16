using Microsoft.AspNetCore.Identity;
using Microsoft.Data.SqlClient;
using System.Text.Json;
namespace Kitap;

public static class Seed
{
    public static async Task Initialize(IServiceProvider services, bool demo)
    {
        var config = services.GetRequiredService<IConfiguration>();
        var cs = new SqlConnectionStringBuilder(config.GetConnectionString("Kitap"));
        // Explicit new database only. Never migrate or overwrite the original academic database.
        if (cs.InitialCatalog != "KitapApp") throw new InvalidOperationException("Initializer is restricted to KitapApp. Apply reviewed migrations manually for other databases.");
        cs.InitialCatalog = "master";
        await using (var master = new SqlConnection(cs.ConnectionString))
        {
            await master.OpenAsync(); await Database.Exec(master, "IF DB_ID('KitapApp') IS NULL CREATE DATABASE KitapApp");
        }
        await using var c = await services.GetRequiredService<Database>().Open();
        foreach (var script in Directory.GetFiles(Path.Combine(AppContext.BaseDirectory, "database"), "*.sql").Order())
            await Database.Exec(c, await File.ReadAllTextAsync(script));
        var hasher = services.GetRequiredService<PasswordHasher<string>>();
        if (!demo)
        {
            var email = config["Bootstrap:Email"]; var password = config["Bootstrap:Password"];
            if (!string.IsNullOrWhiteSpace(email) && password?.Length >= 12 && await Database.Scalar(c, "SELECT COUNT(*) FROM Users WHERE Role='admin'") == 0)
                await Database.Exec(c, "INSERT Users(OrganizationId,Name,Email,PasswordHash,Role) VALUES(1,N'Администратор',@email,@hash,'admin')", null, ("email", email.Trim().ToLowerInvariant()), ("hash", hasher.HashPassword(email, password)));
            Console.WriteLine("Schema initialized. Use Bootstrap__Email and Bootstrap__Password for first administrator only."); return;
        }
        var books = JsonSerializer.Deserialize<List<SeedBook>>(await File.ReadAllTextAsync(Path.Combine(AppContext.BaseDirectory, "wwwroot", "books.json")), new JsonSerializerOptions { PropertyNameCaseInsensitive = true })!;
        foreach (var org in new[] { 1, 2 })
        {
            foreach (var role in new[] { "reader", "librarian", "admin" })
            {
                var email = $"{role}@demo.kitap";
                if (await Database.Scalar(c, "SELECT COUNT(*) FROM Users WHERE OrganizationId=@org AND Email=@email", null, ("org", org), ("email", email)) == 0)
                    await Database.Exec(c, "INSERT Users(OrganizationId,Name,Email,PasswordHash,Role) VALUES(@org,@name,@email,@hash,@role)", null, ("org", org), ("name", role == "reader" ? "Айдана" : role == "librarian" ? "Аружан · кітапханашы" : "KITAP · Admin"), ("email", email), ("hash", hasher.HashPassword(email, Guid.NewGuid().ToString() + Guid.NewGuid())), ("role", role));
            }
            if (await Database.Scalar(c, "SELECT COUNT(*) FROM Books WHERE OrganizationId=@org", null, ("org", org)) > 0) continue;
            foreach (var b in books)
            {
                var id = await Database.Scalar(c, "INSERT Books(OrganizationId,Title,Author,Category,Language,Description,Cover,PublishedYear) OUTPUT INSERTED.Id VALUES(@org,@title,@author,@category,@language,@description,@cover,@year)", null, ("org", org), ("title", b.Title), ("author", b.Author), ("category", b.Category), ("language", b.Language), ("description", b.Description), ("cover", b.Cover), ("year", b.PublishedYear));
                for (var i = 1; i <= b.Copies; i++) await Database.Exec(c, "INSERT Copies(OrganizationId,BookId,InventoryNumber,Location) VALUES(@org,@book,@number,@location)", null, ("org", org), ("book", id), ("number", $"K-{id:D4}-{i:D2}"), ("location", "Оқу залы / Читальный зал · A" + (id % 4 + 1)));
            }
        }
        Console.WriteLine("KitapApp initialized. Development demo identities enabled; no fixed account passwords are created.");
    }
    private sealed record SeedBook(string Title, string Author, string Category, string Language, string Description, string Cover, int PublishedYear, int Copies);
}
