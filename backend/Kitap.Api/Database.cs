using Microsoft.Data.SqlClient;
using System.Data;
namespace Kitap;

public sealed class Database(IConfiguration configuration)
{
    public async Task<SqlConnection> Open()
    {
        var connection = new SqlConnection(configuration.GetConnectionString("Kitap"));
        await connection.OpenAsync();
        return connection;
    }
    public static SqlCommand Command(SqlConnection c, string sql, SqlTransaction? tx = null, params (string, object?)[] args)
    {
        var cmd = new SqlCommand(sql, c, tx) { CommandTimeout = 15 };
        foreach (var (name, value) in args)
        {
            var p = cmd.Parameters.AddWithValue("@" + name, value ?? DBNull.Value);
            if (value is string s) { p.SqlDbType = SqlDbType.NVarChar; p.Size = s.Length > 4000 ? -1 : Math.Max(s.Length, 1); }
        }
        return cmd;
    }
    public static async Task<List<Dictionary<string, object?>>> Rows(SqlConnection c, string sql, SqlTransaction? tx = null, params (string, object?)[] args)
    {
        using var cmd = Command(c, sql, tx, args);
        using var reader = await cmd.ExecuteReaderAsync();
        var result = new List<Dictionary<string, object?>>();
        while (await reader.ReadAsync())
        {
            var row = new Dictionary<string, object?>();
            for (var i = 0; i < reader.FieldCount; i++)
                row[char.ToLowerInvariant(reader.GetName(i)[0]) + reader.GetName(i)[1..]] = reader.IsDBNull(i) ? null : reader.GetValue(i) is DateTime dt ? DateTime.SpecifyKind(dt, DateTimeKind.Utc) : reader.GetValue(i);
            result.Add(row);
        }
        return result;
    }
    public static async Task<int> Exec(SqlConnection c, string sql, SqlTransaction? tx = null, params (string, object?)[] args)
    { using var cmd = Command(c, sql, tx, args); return await cmd.ExecuteNonQueryAsync(); }
    public static async Task<int> Scalar(SqlConnection c, string sql, SqlTransaction? tx = null, params (string, object?)[] args)
    { using var cmd = Command(c, sql, tx, args); return Convert.ToInt32(await cmd.ExecuteScalarAsync()); }
}

public sealed class ApiError(int status, string code) : Exception(code)
{ public int Status { get; } = status; public string Code { get; } = code; }
