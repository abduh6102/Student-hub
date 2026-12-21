using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using StudentHub;

// ---------------------------------------------------------------------------
// Program.cs — ASP.NET Core Minimal API Backend for Student Hub
//
// Provides:
//   - Multi-user authentication endpoints (/api/register, /api/login,
//     /api/logout, /api/me, /api/users)
//   - Per-user Student Hub workspace sync endpoints (GET / PUT /api/data)
//   - Whitelisted static serving for frontend HTML, CSS, and JS files only
//     (blocks direct HTTP download of .cs, .csproj, .py, and .db files)
//
// Run locally with:
//     dotnet run
// ---------------------------------------------------------------------------

var builder = WebApplication.CreateBuilder(args);

// Allow local cross-origin requests (e.g., if opened via Live Server or file://)
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyMethod().AllowAnyHeader());
});

var app = builder.Build();
app.UseCors();

// Keep student_hub.db in the project root directory (ContentRootPath)
string contentRoot = builder.Environment.ContentRootPath;
var db = new Database(Path.Combine(contentRoot, "student_hub.db"));
db.InitDb();

// Explicit whitelist of frontend files allowed to be served over HTTP
var frontendFiles = new Dictionary<string, string>(StringComparer.Ordinal)
{
    ["login.html"] = "text/html; charset=utf-8",
    ["index.html"] = "text/html; charset=utf-8",
    ["assignments.html"] = "text/html; charset=utf-8",
    ["timetable.html"] = "text/html; charset=utf-8",
    ["exams.html"] = "text/html; charset=utf-8",
    ["timer.html"] = "text/html; charset=utf-8",
    ["style.css"] = "text/css; charset=utf-8",
    ["app.js"] = "application/javascript; charset=utf-8"
};

// Validation regular expressions (mirrors client-side validation in app.js)
var usernameRegex = new Regex(@"^[A-Za-z0-9_]{3,}$", RegexOptions.Compiled);
var emailRegex = new Regex(@"^[^@\s]+@[^@\s]+\.[^@\s]+$", RegexOptions.Compiled);

// ---------------------------------------------------------------------------
// Authentication & Error Helpers
// ---------------------------------------------------------------------------

static IResult ErrorJson(int statusCode, string detail) =>
    Results.Json(new { detail }, statusCode: statusCode);

static string? ExtractBearerToken(HttpContext context)
{
    string header = context.Request.Headers.Authorization.ToString();
    if (string.IsNullOrWhiteSpace(header) ||
        !header.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
    {
        return null;
    }

    string token = header["Bearer ".Length..].Trim();
    return string.IsNullOrEmpty(token) ? null : token;
}

static (UserDto? User, IResult? Error) GetCurrentUser(HttpContext context, Database db)
{
    string? token = ExtractBearerToken(context);
    if (token is null)
    {
        return (null, ErrorJson(401, "Not logged in. Please sign in first."));
    }

    UserDto? user = db.GetUserByToken(token);
    if (user is null)
    {
        return (null, ErrorJson(401, "Invalid or expired session. Please sign in again."));
    }

    return (user, null);
}

// ---------------------------------------------------------------------------
// Authentication REST API Endpoints
// ---------------------------------------------------------------------------

app.MapPost("/api/register", (RegisterRequest payload) =>
{
    string fullName = (payload.FullName ?? string.Empty).Trim();
    string username = (payload.Username ?? string.Empty).Trim();
    string email = (payload.Email ?? string.Empty).Trim();
    string password = payload.Password ?? string.Empty;

    if (string.IsNullOrWhiteSpace(fullName))
    {
        return ErrorJson(400, "Full name is required.");
    }

    if (!usernameRegex.IsMatch(username))
    {
        return ErrorJson(400, "Username must be at least 3 characters and use only letters, numbers, or underscores.");
    }

    if (!emailRegex.IsMatch(email))
    {
        return ErrorJson(400, "Please enter a valid email address.");
    }

    if (password.Length < 6)
    {
        return ErrorJson(400, "Password must be at least 6 characters long.");
    }

    try
    {
        UserDto user = db.CreateUser(username, fullName, email, password);
        string token = db.CreateSession(user.Id);

        return Results.Json(
            new
            {
                message = "Account created successfully!",
                token,
                user
            },
            statusCode: 201
        );
    }
    catch (InvalidOperationException ex)
    {
        return ErrorJson(400, ex.Message);
    }
});

app.MapPost("/api/login", (LoginRequest payload) =>
{
    string identifier = (payload.Username ?? string.Empty).Trim();
    string password = payload.Password ?? string.Empty;

    if (string.IsNullOrWhiteSpace(identifier) || string.IsNullOrEmpty(password))
    {
        return ErrorJson(400, "Please enter both your username/email and password.");
    }

    UserDto? user = db.AuthenticateUser(identifier, password);
    if (user is null)
    {
        return ErrorJson(401, "Invalid username/email or password.");
    }

    string token = db.CreateSession(user.Id);
    return Results.Ok(new
    {
        message = "Login successful!",
        token,
        user
    });
});

app.MapPost("/api/logout", (HttpContext context) =>
{
    string? token = ExtractBearerToken(context);
    if (token is not null)
    {
        db.DeleteSession(token);
    }

    return Results.Ok(new { message = "Logged out successfully." });
});

app.MapGet("/api/me", (HttpContext context) =>
{
    var (user, error) = GetCurrentUser(context, db);
    if (error is not null)
    {
        return error;
    }

    return Results.Ok(new { user });
});

app.MapGet("/api/users", () =>
{
    return Results.Ok(new { users = db.ListUsers() });
});

// ---------------------------------------------------------------------------
// Per-User Student Hub Data Endpoints
// ---------------------------------------------------------------------------

app.MapGet("/api/data", (HttpContext context) =>
{
    var (user, error) = GetCurrentUser(context, db);
    if (error is not null)
    {
        return error;
    }

    HubDataDto? hubData = db.GetUserHubData(user!.Id);
    if (hubData is null)
    {
        return Results.Ok(new { has_data = false });
    }

    return Results.Ok(new
    {
        has_data = true,
        tasks = hubData.Tasks,
        lectures = hubData.Lectures,
        exams = hubData.Exams,
        timer = hubData.Timer
    });
});

app.MapPut("/api/data", (HttpContext context, HubDataRequest payload) =>
{
    var (user, error) = GetCurrentUser(context, db);
    if (error is not null)
    {
        return error;
    }

    if (payload.Tasks.ValueKind != JsonValueKind.Array ||
        payload.Lectures.ValueKind != JsonValueKind.Array ||
        payload.Exams.ValueKind != JsonValueKind.Array ||
        payload.Timer.ValueKind != JsonValueKind.Object)
    {
        return ErrorJson(400, "Invalid hub data payload.");
    }

    db.SaveUserHubData(user!.Id, payload.Tasks, payload.Lectures, payload.Exams, payload.Timer);
    return Results.Ok(new { message = "Data saved." });
});

// ---------------------------------------------------------------------------
// Whitelisted Static Frontend Serving (Blocks .cs, .csproj, .py, and .db)
// ---------------------------------------------------------------------------

app.MapGet("/", () =>
{
    string loginPath = Path.Combine(contentRoot, "login.html");
    return File.Exists(loginPath)
        ? Results.File(loginPath, "text/html; charset=utf-8")
        : ErrorJson(404, "File not found.");
});

app.MapGet("/{filename}", (string filename) =>
{
    if (frontendFiles.TryGetValue(filename, out string? contentType))
    {
        string fullPath = Path.Combine(contentRoot, filename);
        if (File.Exists(fullPath))
        {
            return Results.File(fullPath, contentType);
        }
    }

    return ErrorJson(404, "File not found.");
});

app.Run();

// ---------------------------------------------------------------------------
// Request Body Schemas
// ---------------------------------------------------------------------------

public record RegisterRequest(
    [property: JsonPropertyName("username")] string? Username,
    [property: JsonPropertyName("full_name")] string? FullName,
    [property: JsonPropertyName("email")] string? Email,
    [property: JsonPropertyName("password")] string? Password
);

public record LoginRequest(
    [property: JsonPropertyName("username")] string? Username,
    [property: JsonPropertyName("password")] string? Password
);

public record HubDataRequest(
    [property: JsonPropertyName("tasks")] JsonElement Tasks,
    [property: JsonPropertyName("lectures")] JsonElement Lectures,
    [property: JsonPropertyName("exams")] JsonElement Exams,
    [property: JsonPropertyName("timer")] JsonElement Timer
);
