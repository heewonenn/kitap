using Microsoft.Data.SqlClient;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
namespace Kitap;

public sealed class Circulation(Database database)
{
    // All circulation writers serialize on the organization/book row, including the timer.
    public static async Task LockBook(SqlConnection c, SqlTransaction tx, int org, int book)
    {
        var found = await Database.Scalar(c, "SELECT COUNT(*) FROM Books WITH(UPDLOCK,HOLDLOCK) WHERE Id=@book AND OrganizationId=@org AND Archived=0", tx, ("book", book), ("org", org));
        if (found == 0) throw new ApiError(404, "NOT_FOUND");
    }
    public static async Task Allocate(SqlConnection c, SqlTransaction tx, int org, int book)
    {
        await Database.Exec(c, "UPDATE Copies SET State='available' WHERE Id IN(SELECT CopyId FROM Reservations WHERE OrganizationId=@org AND BookId=@book AND State='ready' AND ExpiresAt<=SYSUTCDATETIME()); UPDATE Reservations SET State='expired',Active=0 WHERE OrganizationId=@org AND BookId=@book AND State='ready' AND ExpiresAt<=SYSUTCDATETIME()", tx, ("org", org), ("book", book));
        while (true)
        {
            var copy = await Database.Scalar(c, "SELECT COALESCE(MIN(Id),0) FROM Copies WHERE OrganizationId=@org AND BookId=@book AND State='available'", tx, ("org", org), ("book", book));
            var rows = await Database.Rows(c, "SELECT TOP 1 r.Id,r.UserId FROM Reservations r JOIN Users u ON u.Id=r.UserId WHERE r.OrganizationId=@org AND r.BookId=@book AND r.State='waiting' AND u.Active=1 ORDER BY r.RequestedAt,r.Id", tx, ("org", org), ("book", book));
            if (copy == 0 || rows.Count == 0) break;
            await Database.Exec(c, "UPDATE Reservations SET State='ready',CopyId=@copy,ReadyAt=SYSUTCDATETIME(),ExpiresAt=DATEADD(hour,(SELECT HoldHours FROM Organizations WHERE Id=@org),SYSUTCDATETIME()) WHERE Id=@id; UPDATE Copies SET State='held' WHERE Id=@copy; INSERT Notifications(UserId,Kind,BookId) VALUES(@user,'ready',@book)", tx, ("copy", copy), ("org", org), ("id", rows[0]["id"]), ("user", rows[0]["userId"]), ("book", book));
        }
    }
    public async Task<string> Mutate(int org, int actor, Guid requestId, string action, int entity, int reader = 0)
    {
        if (requestId == Guid.Empty) throw new ApiError(400, "REQUEST_ID_REQUIRED");
        var fingerprint = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{org}:{action}:{entity}:{reader}")));
        await using var c = await database.Open();
        await using var tx = (SqlTransaction)await c.BeginTransactionAsync();
        // Serialize identical user requests before acquiring book locks.
        await Database.Scalar(c, "SELECT COUNT(*) FROM Users WITH(UPDLOCK,HOLDLOCK) WHERE Id=@actor", tx, ("actor", actor));
        var old = await Database.Rows(c, "SELECT Fingerprint,Result FROM Operations WHERE UserId=@actor AND RequestId=@key", tx, ("actor", actor), ("key", requestId));
        if (old.Count > 0)
        {
            if ((string)old[0]["fingerprint"]! != fingerprint) throw new ApiError(409, "IDEMPOTENCY_CONFLICT");
            await tx.CommitAsync(); return (string)old[0]["result"]!;
        }
        int book = entity;
        if (action == "cancel") book = await Database.Scalar(c, "SELECT COALESCE(MAX(BookId),0) FROM Reservations WHERE Id=@id AND UserId=@actor AND OrganizationId=@org", tx, ("id", entity), ("actor", actor), ("org", org));
        if (action == "loan") book = await Database.Scalar(c, "SELECT COALESCE(MAX(BookId),0) FROM Copies WHERE Id=@id AND OrganizationId=@org", tx, ("id", entity), ("org", org));
        if (action == "return") book = await Database.Scalar(c, "SELECT COALESCE(MAX(c.BookId),0) FROM Loans l JOIN Copies c ON c.Id=l.CopyId WHERE l.Id=@id AND l.OrganizationId=@org", tx, ("id", entity), ("org", org));
        await LockBook(c, tx, org, book);
        await Allocate(c, tx, org, book);
        int id = entity;
        switch (action)
        {
            case "reserve":
                if (await Database.Scalar(c, "SELECT COUNT(*) FROM Reservations WHERE OrganizationId=@org AND BookId=@book AND UserId=@actor AND Active=1", tx, ("org", org), ("book", book), ("actor", actor)) > 0) throw new ApiError(409, "ALREADY_QUEUED");
                if (await Database.Scalar(c, "SELECT COUNT(*) FROM Loans l JOIN Copies c ON c.Id=l.CopyId WHERE l.UserId=@actor AND l.ReturnedAt IS NULL AND c.BookId=@book", tx, ("actor", actor), ("book", book)) > 0) throw new ApiError(409, "ALREADY_BORROWED");
                id = await Database.Scalar(c, "INSERT Reservations(OrganizationId,UserId,BookId,State) OUTPUT INSERTED.Id VALUES(@org,@actor,@book,'waiting')", tx, ("org", org), ("actor", actor), ("book", book));
                await Allocate(c, tx, org, book);
                break;
            case "cancel":
                await Database.Exec(c, "UPDATE Copies SET State='available' WHERE Id IN(SELECT CopyId FROM Reservations WHERE Id=@id AND State='ready'); UPDATE Reservations SET State='cancelled',Active=0 WHERE Id=@id AND Active=1", tx, ("id", entity));
                await Allocate(c, tx, org, book); break;
            case "loan":
                if (await Database.Scalar(c, "SELECT COUNT(*) FROM Users WHERE Id=@reader AND OrganizationId=@org AND Active=1", tx, ("reader", reader), ("org", org)) == 0) throw new ApiError(404, "READER_NOT_FOUND");
                if (await Database.Scalar(c, "SELECT COUNT(*) FROM Loans WHERE UserId=@reader AND ReturnedAt IS NULL AND DueAt<SYSUTCDATETIME()", tx, ("reader", reader)) > 0) throw new ApiError(409, "OVERDUE_LOAN");
                if (await Database.Scalar(c, "SELECT COUNT(*) FROM Reservations WHERE UserId=@reader AND BookId=@book AND State='ready' AND CopyId<>@copy", tx, ("reader", reader), ("book", book), ("copy", entity)) > 0) throw new ApiError(409, "USE_RESERVED_COPY");
                if (await Database.Scalar(c, "SELECT COUNT(*) FROM Loans l JOIN Copies c ON c.Id=l.CopyId WHERE l.UserId=@reader AND c.BookId=@book AND l.ReturnedAt IS NULL", tx, ("reader", reader), ("book", book)) > 0) throw new ApiError(409, "ALREADY_BORROWED");
                if (await Database.Scalar(c, "SELECT COUNT(*) FROM Copies WHERE Id=@copy AND (State='available' OR (State='held' AND EXISTS(SELECT 1 FROM Reservations WHERE CopyId=@copy AND UserId=@reader AND State='ready' AND ExpiresAt>SYSUTCDATETIME())))", tx, ("copy", entity), ("reader", reader)) == 0) throw new ApiError(409, "COPY_UNAVAILABLE");
                await Database.Exec(c, "UPDATE Copies SET State='loaned' WHERE Id=@copy; UPDATE Reservations SET State='completed',Active=0 WHERE UserId=@reader AND BookId=@book AND Active=1", tx, ("copy", entity), ("reader", reader), ("book", book));
                id = await Database.Scalar(c, "INSERT Loans(OrganizationId,UserId,CopyId,IssuedAt,DueAt) OUTPUT INSERTED.Id VALUES(@org,@reader,@copy,SYSUTCDATETIME(),DATEADD(day,(SELECT LoanDays FROM Organizations WHERE Id=@org),SYSUTCDATETIME()))", tx, ("org", org), ("reader", reader), ("copy", entity));
                break;
            case "return":
                var loan = await Database.Rows(c, "SELECT CopyId,ReturnedAt FROM Loans WHERE Id=@id AND OrganizationId=@org", tx, ("id", entity), ("org", org));
                if (loan.Count == 0) throw new ApiError(404, "NOT_FOUND");
                if (loan[0]["returnedAt"] == null)
                {
                    await Database.Exec(c, "UPDATE Loans SET ReturnedAt=SYSUTCDATETIME() WHERE Id=@id; UPDATE Copies SET State='available' WHERE Id=@copy", tx, ("id", entity), ("copy", loan[0]["copyId"]));
                    await Allocate(c, tx, org, book);
                }
                break;
            default: throw new ApiError(400, "INVALID_ACTION");
        }
        var result = JsonSerializer.Serialize(new { id, success = true });
        await Database.Exec(c, "INSERT Operations(UserId,RequestId,Fingerprint,Result) VALUES(@actor,@key,@fingerprint,@result); INSERT Audit(OrganizationId,UserId,Action,EntityId) VALUES(@org,@actor,@action,@id)", tx, ("actor", actor), ("key", requestId), ("fingerprint", fingerprint), ("result", result), ("org", org), ("action", action), ("id", id));
        await tx.CommitAsync(); return result;
    }
    public async Task Sweep()
    {
        await using var c = await database.Open();
        var books = await Database.Rows(c, "SELECT DISTINCT OrganizationId,BookId FROM Reservations WHERE State='ready' AND ExpiresAt<=SYSUTCDATETIME()");
        foreach (var b in books)
        {
            await using var tx = (SqlTransaction)await c.BeginTransactionAsync();
            await LockBook(c, tx, (int)b["organizationId"]!, (int)b["bookId"]!);
            await Allocate(c, tx, (int)b["organizationId"]!, (int)b["bookId"]!);
            await tx.CommitAsync();
        }
    }
}
public sealed class HoldTimer(IServiceScopeFactory scopes, ILogger<HoldTimer> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(30));
        while (await timer.WaitForNextTickAsync(stoppingToken))
        { try { using var scope = scopes.CreateScope(); await scope.ServiceProvider.GetRequiredService<Circulation>().Sweep(); } catch (Exception ex) { logger.LogError(ex, "Reservation timer failed"); } }
    }
}
