using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Data.Sqlite;

namespace StudentHub;

// ---------------------------------------------------------------------------
// Data Transfer Objects (DTOs) with exact snake_case JSON keys for app.js
// ---------------------------------------------------------------------------

public record UserDto(
    [property: JsonPropertyName("id")] long Id,
    [property: JsonPropertyName("username")] string Username,
    [property: JsonPropertyName("full_name")] string FullName,
    [property: JsonPropertyName("email")] string Email
);

public record UserSummaryDto(
    [property: JsonPropertyName("id")] long Id,
    [property: JsonPropertyName("username")] string Username,
    [property: JsonPropertyName("full_name")] string FullName,
    [property: JsonPropertyName("email")] string Email,
    [property: JsonPropertyName("created_at")] string CreatedAt
);

public record HubDataDto(
    JsonElement Tasks,
    JsonElement Lectures,
    JsonElement Exams,
    JsonElement Timer
);

/// <summary>
/// Database.cs — SQLite Database Layer for Student Hub (ASP.NET Core)
///
/// Handles all relational database operations using Microsoft.Data.Sqlite:
///   - Creating tables (users, sessions, user_hub_data) with foreign keys
///   - Salted SHA-256 password hashing (salt$hex_digest) & constant-time verification
///   - Parameterized SQL queries (@param) to prevent SQL injection
///   - Seeding demo student accounts (alice, omar) on first startup
/// </summary>
public class Database
{
    private readonly string _connectionString;

    public Database(string dbPath)
    {
        var builder = new SqliteConnectionStringBuilder
        {
            DataSource = dbPath,
            ForeignKeys = true
        };
        _connectionString = builder.ToString();
    }

    private SqliteConnection OpenConnection()
    {
        var conn = new SqliteConnection(_connectionString);
        conn.Open();

        // Enforce foreign key constraints explicitly on every SQLite connection
        using var pragmaCmd = conn.CreateCommand();
        pragmaCmd.CommandText = "PRAGMA foreign_keys = ON;";
        pragmaCmd.ExecuteNonQuery();

        return conn;
    }

    // -----------------------------------------------------------------------
    // Password Hashing Helpers (Matches salt$sha256_hex_digest format)
    // -----------------------------------------------------------------------

    /// <summary>
    /// Hash a plain-text password using a unique 16-byte random salt and SHA-256.
    /// Stored format: "&lt;32-char lowercase hex salt&gt;$&lt;64-char lowercase sha256 digest&gt;"
    /// </summary>
    public static string HashPassword(string password)
    {
        string salt = Convert.ToHexStringLower(RandomNumberGenerator.GetBytes(16));
        byte[] hashBytes = SHA256.HashData(Encoding.UTF8.GetBytes(salt + password));
        string digest = Convert.ToHexStringLower(hashBytes);
        return $"{salt}${digest}";
    }

    /// <summary>
    /// Verify a plain-text password against a stored salted SHA-256 hash using
    /// constant-time comparison to prevent timing attacks.
    /// </summary>
    public static bool VerifyPassword(string plainPassword, string storedHash)
    {
        int separatorIndex = storedHash.IndexOf('$');
        if (separatorIndex <= 0)
        {
            return false;
        }

        string salt = storedHash[..separatorIndex];
        string expectedDigest = storedHash[(separatorIndex + 1)..].ToLowerInvariant();
        string actualDigest = Convert.ToHexStringLower(
            SHA256.HashData(Encoding.UTF8.GetBytes(salt + plainPassword))
        );

        byte[] actualBytes = Encoding.UTF8.GetBytes(actualDigest);
        byte[] expectedBytes = Encoding.UTF8.GetBytes(expectedDigest);

        return CryptographicOperations.FixedTimeEquals(actualBytes, expectedBytes);
    }

    // -----------------------------------------------------------------------
    // Schema Initialization & Demo Account Seeding
    // -----------------------------------------------------------------------

    public void InitDb()
    {
        using var conn = OpenConnection();

        using (var cmd = conn.CreateCommand())
        {
            cmd.CommandText = """
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE NOT NULL,
                    full_name TEXT NOT NULL,
                    email TEXT UNIQUE NOT NULL,
                    password_hash TEXT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                );

                CREATE TABLE IF NOT EXISTS sessions (
                    token TEXT PRIMARY KEY,
                    user_id INTEGER NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS user_hub_data (
                    user_id INTEGER PRIMARY KEY,
                    tasks_json TEXT NOT NULL,
                    lectures_json TEXT NOT NULL,
                    exams_json TEXT NOT NULL,
                    timer_json TEXT NOT NULL,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
                );
                """;
            cmd.ExecuteNonQuery();
        }

        // Seed two demo accounts if the users table is empty
        using var countCmd = conn.CreateCommand();
        countCmd.CommandText = "SELECT COUNT(*) FROM users;";
        long totalUsers = Convert.ToInt64(countCmd.ExecuteScalar());

        if (totalUsers == 0)
        {
            var demoUsers = new[]
            {
                ("alice", "Alice Johnson", "alice@university.edu", HashPassword("password123")),
                ("omar", "Omar Hassan", "omar@university.edu", HashPassword("password123"))
            };

            foreach (var (username, fullName, email, passwordHash) in demoUsers)
            {
                using var insertCmd = conn.CreateCommand();
                insertCmd.CommandText = """
                    INSERT INTO users (username, full_name, email, password_hash)
                    VALUES (@username, @fullName, @email, @passwordHash);
                    """;
                insertCmd.Parameters.AddWithValue("@username", username);
                insertCmd.Parameters.AddWithValue("@fullName", fullName);
                insertCmd.Parameters.AddWithValue("@email", email);
                insertCmd.Parameters.AddWithValue("@passwordHash", passwordHash);
                insertCmd.ExecuteNonQuery();
            }
        }
    }

    // -----------------------------------------------------------------------
    // User Account CRUD Methods
    // -----------------------------------------------------------------------

    public UserDto CreateUser(string username, string fullName, string email, string password)
    {
        string cleanUsername = username.Trim().ToLowerInvariant();
        string cleanFullName = fullName.Trim();
        string cleanEmail = email.Trim().ToLowerInvariant();
        string passwordHash = HashPassword(password);

        using var conn = OpenConnection();

        // Check for existing username
        using (var checkUserCmd = conn.CreateCommand())
        {
            checkUserCmd.CommandText = "SELECT id FROM users WHERE LOWER(username) = @username;";
            checkUserCmd.Parameters.AddWithValue("@username", cleanUsername);
            if (checkUserCmd.ExecuteScalar() is not null)
            {
                throw new InvalidOperationException("That username is already taken. Please choose another one.");
            }
        }

        // Check for existing email
        using (var checkEmailCmd = conn.CreateCommand())
        {
            checkEmailCmd.CommandText = "SELECT id FROM users WHERE LOWER(email) = @email;";
            checkEmailCmd.Parameters.AddWithValue("@email", cleanEmail);
            if (checkEmailCmd.ExecuteScalar() is not null)
            {
                throw new InvalidOperationException("An account with this email address already exists.");
            }
        }

        try
        {
            using var insertCmd = conn.CreateCommand();
            insertCmd.CommandText = """
                INSERT INTO users (username, full_name, email, password_hash)
                VALUES (@username, @fullName, @email, @passwordHash);
                SELECT last_insert_rowid();
                """;
            insertCmd.Parameters.AddWithValue("@username", cleanUsername);
            insertCmd.Parameters.AddWithValue("@fullName", cleanFullName);
            insertCmd.Parameters.AddWithValue("@email", cleanEmail);
            insertCmd.Parameters.AddWithValue("@passwordHash", passwordHash);

            long userId = Convert.ToInt64(insertCmd.ExecuteScalar());

            // Initialize a clean, empty workspace for every newly created account
            using var initDataCmd = conn.CreateCommand();
            initDataCmd.CommandText = """
                INSERT INTO user_hub_data (user_id, tasks_json, lectures_json, exams_json, timer_json, updated_at)
                VALUES (@userId, @tasksJson, @lecturesJson, @examsJson, @timerJson, CURRENT_TIMESTAMP);
                """;
            initDataCmd.Parameters.AddWithValue("@userId", userId);
            initDataCmd.Parameters.AddWithValue("@tasksJson", "[]");
            initDataCmd.Parameters.AddWithValue("@lecturesJson", "[]");
            initDataCmd.Parameters.AddWithValue("@examsJson", "[]");
            initDataCmd.Parameters.AddWithValue(
                "@timerJson",
                "{\"focusMinutes\":25,\"shortBreakMinutes\":5,\"longBreakMinutes\":15,\"completedSessions\":0,\"totalFocusedMinutes\":0}"
            );
            initDataCmd.ExecuteNonQuery();

            return new UserDto(userId, cleanUsername, cleanFullName, cleanEmail);
        }
        catch (SqliteException ex) when (ex.SqliteErrorCode == 19)
        {
            throw new InvalidOperationException("Username or email is already registered.", ex);
        }
    }

    public UserDto? AuthenticateUser(string identifier, string password)
    {
        string cleanIdentifier = identifier.Trim().ToLowerInvariant();

        using var conn = OpenConnection();
        using var cmd = conn.CreateCommand();
        cmd.CommandText = """
            SELECT id, username, full_name, email, password_hash
            FROM users
            WHERE LOWER(username) = @id OR LOWER(email) = @id;
            """;
        cmd.Parameters.AddWithValue("@id", cleanIdentifier);

        using var reader = cmd.ExecuteReader();
        if (!reader.Read())
        {
            return null;
        }

        string storedHash = reader.GetString(4);
        if (!VerifyPassword(password, storedHash))
        {
            return null;
        }

        return new UserDto(
            Id: reader.GetInt64(0),
            Username: reader.GetString(1),
            FullName: reader.GetString(2),
            Email: reader.GetString(3)
        );
    }

    public List<UserSummaryDto> ListUsers()
    {
        var users = new List<UserSummaryDto>();

        using var conn = OpenConnection();
        using var cmd = conn.CreateCommand();
        cmd.CommandText = """
            SELECT id, username, full_name, email, COALESCE(CAST(created_at AS TEXT), '')
            FROM users
            ORDER BY id ASC;
            """;

        using var reader = cmd.ExecuteReader();
        while (reader.Read())
        {
            users.Add(new UserSummaryDto(
                Id: reader.GetInt64(0),
                Username: reader.GetString(1),
                FullName: reader.GetString(2),
                Email: reader.GetString(3),
                CreatedAt: reader.GetString(4)
            ));
        }

        return users;
    }

    // -----------------------------------------------------------------------
    // Session Management Methods
    // -----------------------------------------------------------------------

    public string CreateSession(long userId)
    {
        // Generate a cryptographically random URL-safe Bearer token (32 bytes)
        string token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32))
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');

        using var conn = OpenConnection();
        using var cmd = conn.CreateCommand();
        cmd.CommandText = "INSERT INTO sessions (token, user_id) VALUES (@token, @userId);";
        cmd.Parameters.AddWithValue("@token", token);
        cmd.Parameters.AddWithValue("@userId", userId);
        cmd.ExecuteNonQuery();

        return token;
    }

    public UserDto? GetUserByToken(string token)
    {
        using var conn = OpenConnection();
        using var cmd = conn.CreateCommand();
        cmd.CommandText = """
            SELECT u.id, u.username, u.full_name, u.email
            FROM sessions s
            JOIN users u ON s.user_id = u.id
            WHERE s.token = @token;
            """;
        cmd.Parameters.AddWithValue("@token", token);

        using var reader = cmd.ExecuteReader();
        if (!reader.Read())
        {
            return null;
        }

        return new UserDto(
            Id: reader.GetInt64(0),
            Username: reader.GetString(1),
            FullName: reader.GetString(2),
            Email: reader.GetString(3)
        );
    }

    public void DeleteSession(string token)
    {
        using var conn = OpenConnection();
        using var cmd = conn.CreateCommand();
        cmd.CommandText = "DELETE FROM sessions WHERE token = @token;";
        cmd.Parameters.AddWithValue("@token", token);
        cmd.ExecuteNonQuery();
    }

    // -----------------------------------------------------------------------
    // Per-User Student Hub Data Methods
    // -----------------------------------------------------------------------

    public HubDataDto? GetUserHubData(long userId)
    {
        using var conn = OpenConnection();
        using var cmd = conn.CreateCommand();
        cmd.CommandText = """
            SELECT tasks_json, lectures_json, exams_json, timer_json
            FROM user_hub_data
            WHERE user_id = @userId;
            """;
        cmd.Parameters.AddWithValue("@userId", userId);

        using var reader = cmd.ExecuteReader();
        if (!reader.Read())
        {
            return null;
        }

        using var tasksDoc = JsonDocument.Parse(reader.GetString(0));
        using var lecturesDoc = JsonDocument.Parse(reader.GetString(1));
        using var examsDoc = JsonDocument.Parse(reader.GetString(2));
        using var timerDoc = JsonDocument.Parse(reader.GetString(3));

        return new HubDataDto(
            Tasks: tasksDoc.RootElement.Clone(),
            Lectures: lecturesDoc.RootElement.Clone(),
            Exams: examsDoc.RootElement.Clone(),
            Timer: timerDoc.RootElement.Clone()
        );
    }

    public void SaveUserHubData(
        long userId,
        JsonElement tasks,
        JsonElement lectures,
        JsonElement exams,
        JsonElement timer)
    {
        using var conn = OpenConnection();
        using var cmd = conn.CreateCommand();
        cmd.CommandText = """
            INSERT INTO user_hub_data (user_id, tasks_json, lectures_json, exams_json, timer_json, updated_at)
            VALUES (@userId, @tasksJson, @lecturesJson, @examsJson, @timerJson, CURRENT_TIMESTAMP)
            ON CONFLICT(user_id) DO UPDATE SET
                tasks_json = excluded.tasks_json,
                lectures_json = excluded.lectures_json,
                exams_json = excluded.exams_json,
                timer_json = excluded.timer_json,
                updated_at = CURRENT_TIMESTAMP;
            """;
        cmd.Parameters.AddWithValue("@userId", userId);
        cmd.Parameters.AddWithValue("@tasksJson", tasks.GetRawText());
        cmd.Parameters.AddWithValue("@lecturesJson", lectures.GetRawText());
        cmd.Parameters.AddWithValue("@examsJson", exams.GetRawText());
        cmd.Parameters.AddWithValue("@timerJson", timer.GetRawText());
        cmd.ExecuteNonQuery();
    }
}
