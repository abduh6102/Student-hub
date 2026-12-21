# Student Hub — Multi-User Academic Organizer

A full-stack university academic organizer built with **Semantic HTML5**, **CSS3**, **Vanilla JavaScript**, **ASP.NET Core (C# Minimal API)**, and **SQLite (`Microsoft.Data.Sqlite`)**.

## Features

- **Multi-User Authentication (`login.html`)**: Students can register new accounts, sign in with username or email, and log out safely.
- **Per-User Data Isolation**: Every student gets their own separate assignments, weekly timetable, exam countdowns, and focus timer progress saved in SQLite (`student_hub.db`).
- **Password & Input Security**: Uses random 16-byte per-user salts with SHA-256 hashing (`salt$hex_digest`), constant-time verification (`CryptographicOperations.FixedTimeEquals`), client + server regular expression validation, and parameterized SQL queries (`@param`) to prevent SQL injection.
- **5 Core Modules**: Dashboard (`index.html`), Assignments (`assignments.html`), Weekly Timetable (`timetable.html`), Exams Tracker (`exams.html`), and Pomodoro Focus Timer (`timer.html`) with Light/Dark theme support.

## Project Structure

- `StudentHub.csproj` — ASP.NET Core (.NET 10.0) project configuration referencing `Microsoft.Data.Sqlite`.
- `Properties/launchSettings.json` — Local server profile (`http://127.0.0.1:5000`).
- `Database.cs` — SQLite connection, table schema (`users`, `sessions`, `user_hub_data`), salted SHA-256 password hashing, and CRUD methods.
- `Program.cs` — ASP.NET Core Minimal API endpoints (`/api/register`, `/api/login`, `/api/logout`, `/api/me`, `/api/users`, `/api/data`) and whitelisted static frontend serving.
- `login.html` — Multi-user Sign In and Create Account page.
- `index.html`, `assignments.html`, `timetable.html`, `exams.html`, `timer.html` — Protected Student Hub pages.
- `style.css` — Shared responsive stylesheet with Light/Dark mode variables.
- `app.js` — Client-side auth guard, regex-validated login/registration forms, page controllers, and SQLite sync.

## How to Run

1. **Restore packages & build** (requires .NET 10 SDK):
   ```bash
   dotnet build
   ```

2. **Start the ASP.NET Core server**:
   ```bash
   dotnet run
   ```

3. **Open the app in your browser**:
   - Application Login Page: `http://127.0.0.1:5000`

## Demo Student Accounts

Two demo accounts are pre-seeded in `student_hub.db`:

| Full Name | Username | Email | Password |
| :--- | :--- | :--- | :--- |
| Alice Johnson | `alice` | `alice@university.edu` | `password123` |
| Omar Hassan | `omar` | `omar@university.edu` | `password123` |

You can also register any number of new student accounts using the **Create Account** tab on `login.html`.

## SQLite Database Schema (`student_hub.db`)

1. **`users`**: `id` (PK), `username` (UNIQUE), `full_name`, `email` (UNIQUE), `password_hash`, `created_at`
2. **`sessions`**: `token` (PK), `user_id` (FK -> `users.id`), `created_at`
3. **`user_hub_data`**: `user_id` (PK & FK -> `users.id`), `tasks_json`, `lectures_json`, `exams_json`, `timer_json`, `updated_at`
