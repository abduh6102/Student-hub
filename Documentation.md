# Student Hub — Software Requirements Specification (SRS) & System Documentation

## 1. Executive Summary & Project Overview

**Student Hub** is a full-stack, multi-user web application designed to help university students centralize and organize their academic responsibilities. Built with a strict separation of concerns across **Semantic HTML5** (content), **Modern CSS3** (presentation), and **Vanilla JavaScript** (client-side logic & caching), paired with an **ASP.NET Core (C# Minimal API)** REST backend and an **SQLite (`Microsoft.Data.Sqlite`)** relational database (`student_hub.db`), the system interconnects six frontend modules and a dedicated server-side layer:

1. **Multi-User Authentication Portal ([login.html](./login.html))**: Student Sign In and Create Account portal supporting multiple users, client & server regex validation, one-click demo account quick-fill, and Bearer session tokens.
2. **Dashboard ([index.html](./index.html))**: Personalized academic overview (`Academic Dashboard — <Full Name>`), real-time progress statistics, today's priority tasks, upcoming exam countdowns, and quick-add modal actions.
3. **Assignments Manager ([assignments.html](./assignments.html))**: Task CRUD operations, completion tracking, real-time search/filtering, and overdue task highlighting.
4. **Weekly Timetable ([timetable.html](./timetable.html))**: Saturday-to-Friday class schedule organized by chronological time slots with lecture/lab/tutorial management.
5. **Exams Tracker ([exams.html](./exams.html))**: Assessment schedule management with live 1-second countdown timers and multi-criteria sorting.
6. **Focus Timer ([timer.html](./timer.html))**: Pomodoro-based study timer with customizable focus/break intervals, circular SVG progress visualization, session counter, and audio/browser notifications.
7. **ASP.NET Core & SQLite Backend ([Program.cs](./Program.cs), [Database.cs](./Database.cs), [StudentHub.csproj](./StudentHub.csproj), [README.md](./README.md))**: Lightweight C# Minimal API handling multi-user registration, login/logout, session token validation, salted SHA-256 password hashing, per-user SQLite workspace synchronization, and whitelisted static file serving.

---

## 2. Stakeholder Analysis

| Stakeholder Role | Category | Primary Interests & Goals | System Expectations |
| :--- | :--- | :--- | :--- |
| **University Students** | Primary End Users | Register personal accounts, track assignments, avoid missed deadlines, view weekly class locations, count down to exams, and maintain study focus. | Fast, intuitive interface across laptops, tablets, and phones with private, multi-user accounts and reliable SQLite persistence across sessions. |
| **Course Instructors & TAs** | Academic Evaluators / Secondary Stakeholders | Evaluate full-stack technical quality, code readability for a 2nd-year CS level, semantic HTML/CSS/JS structure, ASP.NET Core REST API design, and SQLite database practices. | Clean separation of HTML/CSS/JS, clear ASP.NET Core Minimal API routes, normalized SQLite tables with foreign keys, salted password hashing, and parameterized SQL queries. |
| **Full-Stack Development Team** | System Builders & Maintainers | Build a modular, readable, and extensible full-stack codebase using ASP.NET Core (`Program.cs`), `Microsoft.Data.Sqlite`, and .NET built-in cryptography (`SHA256`, `RandomNumberGenerator`, `CryptographicOperations`) without heavy ORM bloat. | Clear separation between HTTP routing ([Program.cs](./Program.cs)) and SQL queries ([Database.cs](./Database.cs)), user-scoped `localStorage` caching, and SQLite sync. |
| **University Academic Advisors** | Indirect Stakeholders | Help students improve time management and study habits. | Clear visual indicators for overdue work, completion rates, and logged study sessions per student account. |

---

## 3. Functional Requirements (FR)

### 3.1 Global Navigation, Session Bar & Theme Module
* **FR-GLB-01**: All 5 protected hub pages ([index.html](./index.html), [assignments.html](./assignments.html), [timetable.html](./timetable.html), [exams.html](./exams.html), and [timer.html](./timer.html)) shall provide a persistent top navigation header with active-page indicators (`aria-current="page"`), the signed-in student's profile badge (`#nav-user-badge`), and a **Logout** button (`#btn-logout`). Unauthenticated visitors attempting to open any protected page shall be automatically redirected to [login.html](./login.html).
* **FR-GLB-02**: The system shall allow users to toggle between **Light Mode** and **Dark Mode** across all 6 pages (including [login.html](./login.html)), persisting the selected theme in `localStorage`.
* **FR-GLB-03**: On mobile viewports (`<= 768px`), the navigation bar shall collapse into an accessible hamburger menu toggle and compact header controls without horizontal overflow.
* **FR-GLB-04**: All user data (tasks, lectures, exams, timer settings) shall be isolated per user account and persisted in **SQLite (`user_hub_data`)** via `GET /api/data` and `PUT /api/data`, backed by user-namespaced `localStorage` keys (`<key>_<username>`) and initialized with realistic relative-date seed data on a new account's first login.

### 3.2 Multi-User Authentication & Backend Module ([login.html](./login.html), [Program.cs](./Program.cs), [Database.cs](./Database.cs))
* **FR-AUTH-01**: Users shall be able to register a new student account (`POST /api/register`) by submitting Full Name, Username, University Email, and Password (with confirmation match). Both the client ([app.js](./app.js) via explicit JavaScript `RegExp` patterns `/^[A-Za-z0-9_]{3,}$/` and `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`) and the server ([Program.cs](./Program.cs) via compiled C# `Regex` patterns `^[A-Za-z0-9_]{3,}$` and `^[^@\s]+@[^@\s]+\.[^@\s]+$`) shall validate inputs before persistence, rejecting malformed fields, passwords under 6 characters, or duplicate usernames/emails with clear inline error alerts and HTTP `400`.
* **FR-AUTH-02**: Registered students shall be able to sign in (`POST /api/login`) using either their **Username** or **Email** (trimmed and checked non-empty on both client and server) and Password, receiving a cryptographically random Bearer session token stored in SQLite (`sessions` table) and persisted in `localStorage`.
* **FR-AUTH-03**: On initial startup (`InitDb()`), the SQLite database shall automatically seed two ready-to-use demo student accounts (`alice` / `alice@university.edu` and `omar` / `omar@university.edu`, both with password `password123`), and [login.html](./login.html) shall provide one-click quick-fill buttons for testing multi-user switching.
* **FR-AUTH-04**: Protected pages shall verify active sessions against `GET /api/me` on load (clearing invalid/expired tokens and redirecting to [login.html](./login.html) on HTTP `401`). Clicking **Logout** shall call `POST /api/logout`, remove the token from SQLite, clear local auth storage, and redirect to [login.html](./login.html).
* **FR-AUTH-05**: Every user's academic workspace (`tasks`, `lectures`, `exams`, `timer`) shall be strictly isolated by `user_id` in SQLite (`user_hub_data`) so creating, editing, or deleting items under one student account never affects any other student account.

### 3.3 Dashboard Module ([index.html](./index.html))
* **FR-DSH-01**: The Dashboard shall display a personalized heading (`Academic Dashboard — <Full Name>`) and compute four real-time academic metrics for the active user: **Task Completion Rate (%)** with a visual progress bar, **Pending Tasks Count** (including overdue count), **Upcoming Exams Count**, and **Completed Focus Sessions** (with total focused minutes).
* **FR-DSH-02**: The Dashboard shall display a **"Today's & Priority Tasks"** list showing tasks due today and uncompleted overdue tasks, allowing users to mark tasks as completed directly from the Dashboard and immediately syncing the update to SQLite.
* **FR-DSH-03**: The Dashboard shall display the top 3 nearest **"Upcoming Exams"** with live dynamic countdown timers (`Days`, `Hours`, `Mins`, `Secs`).
* **FR-DSH-04**: The Dashboard shall provide **"Quick Add Task"** and **"Quick Add Exam"** buttons that open modal forms to create new records, sync them to SQLite, and immediately refresh dashboard widgets.

### 3.4 Assignments Module ([assignments.html](./assignments.html))
* **FR-ASN-01**: Users shall be able to **Create**, **Edit**, and **Delete** assignment tasks with fields for Title, Course Name, Due Date, Priority (`High`, `Medium`, `Low`), and Notes.
* **FR-ASN-02**: Users shall be able to toggle the completion status of any task via its checkbox, applying a strikethrough style and updating completion metrics.
* **FR-ASN-03**: Users shall be able to search tasks in real time by keyword matching across title, course, or notes.
* **FR-ASN-04**: Users shall be able to filter tasks by status (`All`, `Pending Only`, `Completed Only`, `Overdue Only`) and by priority (`All`, `High`, `Medium`, `Low`), and sort by Due Date or Priority.
* **FR-ASN-05**: Uncompleted tasks whose due date is earlier than the current local date shall be visually highlighted as **Overdue** and surfaced in a dedicated Overdue Alert Banner at the top of the page.

### 3.5 Timetable Module ([timetable.html](./timetable.html))
* **FR-TMT-01**: The Timetable shall display a weekly schedule spanning **Saturday to Friday** organized by chronological time slots (`08:00 - 09:30` through `17:00 - 18:30`).
* **FR-TMT-02**: Users shall be able to **Add**, **Edit**, and **Delete** class sessions with fields for Subject, Day of Week (`Saturday`–`Friday`), Time Slot, Room/Hall, Session Type (`Lecture`, `Lab`, `Tutorial`), and Instructor Name.
* **FR-TMT-03**: Users shall be able to filter the timetable view to show either the **Full Week (Sat – Fri)** or a single selected day of the week.

### 3.6 Exams Tracker Module ([exams.html](./exams.html))
* **FR-EXM-01**: Users shall be able to **Add**, **Edit**, and **Delete** exams with fields for Course/Exam Title, Exam Date, Start Time, Venue/Location, and Syllabus Topics.
* **FR-EXM-02**: Each exam card shall display a live countdown timer updating every 1 second (`Days`, `Hours`, `Mins`, `Secs`) until the scheduled date and time.
* **FR-EXM-03**: Exams scheduled within 3 days (`< 72 hours`) shall be automatically badged and styled as **Urgent**.
* **FR-EXM-04**: Users shall be able to sort the exams view by **Soonest Exam First**, **Latest Exam First**, or **Alphabetical (A–Z)**.

### 3.7 Focus Timer Module ([timer.html](./timer.html))
* **FR-TMR-01**: The Focus Timer shall provide **Start**, **Pause**, and **Reset** controls alongside a circular SVG progress ring and digital `MM:SS` readout.
* **FR-TMR-02**: Users shall be able to switch between three timer modes: **Focus Session**, **Short Break**, and **Long Break**.
* **FR-TMR-03**: Users shall be able to customize and persist the duration (in minutes) for Focus, Short Break, and Long Break intervals per user account.
* **FR-TMR-04**: Upon completion of a Focus block (`00:00`), the system shall increment the **Completed Study Blocks** counter and **Total Focused Minutes**, persist the update to SQLite, play a Web Audio chime, trigger a toast notification and browser alert, and transition to Break mode.

---

## 4. Non-Functional Requirements (NFR)

| ID | Category | Requirement Description | Target Metric / Verification |
| :--- | :--- | :--- | :--- |
| **NFR-ARCH-01** | **Architectural Separation** | Strict separation of content (`.html`), style ([style.css](./style.css)), client logic ([app.js](./app.js)), API routing ([Program.cs](./Program.cs)), and SQLite persistence ([Database.cs](./Database.cs)) with zero inline `<script>` or `<style>` blocks. | 100% externalized CSS and JS across all 6 HTML files; cleanly decoupled ASP.NET Core backend modules. |
| **NFR-SEM-02** | **Semantic HTML5 & Accessibility** | Use semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`, `<aside>`, `<footer>`), ARIA attributes (`aria-live`, `aria-current`, `aria-selected`, `aria-modal`, `role="alert"`), and keyboard focus states. | Full keyboard navigation and screen-reader landmark compatibility across all 6 pages. |
| **NFR-CSS-03** | **CSS Selector Diversity & Responsiveness** | Employ element, `.class`, `#id`, attribute (`[type="checkbox"]`, `[type="password"]`, `[type="email"]`, `[data-theme="dark"]`), child (`>`), adjacent sibling (`+`), and general sibling (`~`) combinators, with fluid mobile/desktop layouts. | Responsive breakpoints at `960px` and `768px`; zero horizontal page overflow on mobile. |
| **NFR-PERF-04** | **Performance & Tick Efficiency** | Countdown timers and Pomodoro clock ticks shall update only targeted DOM nodes every `1000ms` without re-rendering full page lists or firing unnecessary network requests. | `< 2ms` DOM update time per 1-second tick; backend sync occurs only on state mutations. |
| **NFR-SEC-05** | **Client-Side Security & Input Validation** | All user-supplied strings rendered via template literals shall be sanitized through `escapeHtml()`, profile names/alerts shall be injected with `.textContent`, and registration/login inputs shall be validated client-side with explicit JavaScript `RegExp` checks (`/^[A-Za-z0-9_]{3,}$/`, `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`), whitespace trimming, and password confirmation matching before submission. | 100% protection against stored DOM XSS and immediate client-side rejection of invalid registration/login formats. |
| **NFR-SEC-06** | **Backend & Database Security** | Passwords shall never be stored in plain text — each password is salted with 16 random bytes (`RandomNumberGenerator.GetBytes(16)`), hashed via SHA-256 (`salt$hex_digest`), and verified in constant time (`CryptographicOperations.FixedTimeEquals`). Server-side registration inputs shall be re-validated with compiled C# `Regex` patterns, all SQL statements shall use parameterized `@param` placeholders with `PRAGMA foreign_keys = ON`, and static file serving shall be whitelisted. | Zero plain-text passwords in `student_hub.db`; HTTP `400` on malformed regex inputs; 100% SQL injection prevention; `404` returned for `.cs`, `.csproj`, `.py`, and `.db` HTTP requests. |
| **NFR-REL-07** | **Reliability & Offline Fault Tolerance** | The client state layer shall gracefully fall back to user-scoped `localStorage` (with `try/catch` guards) if the ASP.NET Core backend is temporarily unreachable or browser storage is restricted. | Existing views remain readable and functional during transient backend interruptions. |

---

## 5. System Architecture & UML Diagrams

### 5.1 System Architecture & Full-Stack Component Diagram

```mermaid
flowchart TB
    subgraph Presentation["Presentation Layer (Semantic HTML5 & CSS3)"]
        P0["login.html (Sign In / Register)"]
        P1["index.html (Dashboard)"]
        P2["assignments.html (Assignments)"]
        P3["timetable.html (Timetable)"]
        P4["exams.html (Exams Tracker)"]
        P5["timer.html (Focus Timer)"]
        CSS["style.css (Design Tokens, Grid/Flex, Dark Theme)"]
    end

    subgraph ClientLogic["Client Logic Layer (app.js - Vanilla ES6+)"]
        BOOT["DOMContentLoaded Auth Guard & Theme Controller"]
        MOD_AUTH["initLoginPage() & initUserNavbar()"]
        MOD_DSH["initDashboardPage()"]
        MOD_ASN["initAssignmentsPage()"]
        MOD_TMT["initTimetablePage()"]
        MOD_EXM["initExamsPage()"]
        MOD_TMR["initFocusTimerPage()"]
        SYNC["verifySessionAndLoadData() & syncHubDataToBackend()"]
        CACHE["User-Scoped localStorage Cache (<key>_<username>)"]
    end

    subgraph BackendAPI["Backend API Layer (Program.cs - ASP.NET Core Minimal API)"]
        API_AUTH["Auth Routes (/api/register, /api/login, /api/logout, /api/me, /api/users)"]
        API_DATA["Workspace Sync Routes (GET / PUT /api/data)"]
        STATIC["Whitelisted Static File Server (HTML/CSS/JS only)"]
    end

    subgraph Persistence["Database Layer (Database.cs & student_hub.db - Microsoft.Data.Sqlite)"]
        TBL_USERS["users (id, username, full_name, email, password_hash)"]
        TBL_SESS["sessions (token, user_id, created_at)"]
        TBL_DATA["user_hub_data (user_id, tasks_json, lectures_json, exams_json, timer_json)"]
    end

    STATIC --> P0 & P1 & P2 & P3 & P4 & P5 & CSS
    CSS --> P0 & P1 & P2 & P3 & P4 & P5
    P0 & P1 & P2 & P3 & P4 & P5 --> BOOT
    BOOT --> MOD_AUTH & MOD_DSH & MOD_ASN & MOD_TMT & MOD_EXM & MOD_TMR
    MOD_AUTH --> API_AUTH
    MOD_DSH & MOD_ASN & MOD_TMT & MOD_EXM & MOD_TMR --> SYNC
    SYNC --> CACHE
    SYNC --> API_AUTH & API_DATA
    API_AUTH --> TBL_USERS & TBL_SESS
    API_DATA --> TBL_SESS & TBL_DATA
```

---

### 5.2 UML Use Case Diagram (Actor Interactions)

```mermaid
flowchart LR
    Student(["🎓 University Student"])

    subgraph StudentHub["Student Hub Full-Stack Web Application"]
        UC0["Register Account / Sign In & Sign Out (Multi-User)"]
        UC1["View Personalized Academic Progress & Stats"]
        UC2["Quick Add Task / Exam from Dashboard"]
        UC3["Create, Edit, Delete & Complete Assignments"]
        UC4["Search & Filter Tasks (Status / Priority / Overdue)"]
        UC5["Manage Weekly Timetable (Sat - Fri by Time Slot)"]
        UC6["Track Exams & View Live Countdowns"]
        UC7["Run Pomodoro Focus Timer & Customize Durations"]
        UC8["Toggle Dark / Light Theme"]
        UC9["Sync Isolated User Workspace to SQLite"]
    end

    Student --> UC0
    Student --> UC1
    Student --> UC2
    Student --> UC3
    Student --> UC4
    Student --> UC5
    Student --> UC6
    Student --> UC7
    Student --> UC8

    UC0 -.->|"authenticates"| UC1
    UC2 -.->|"updates"| UC3
    UC2 -.->|"updates"| UC6
    UC3 -.->|"recalculates"| UC1
    UC7 -.->|"increments sessions"| UC1
    UC3 -.->|"persists via /api/data"| UC9
    UC5 -.->|"persists via /api/data"| UC9
    UC6 -.->|"persists via /api/data"| UC9
    UC7 -.->|"persists via /api/data"| UC9
```

---

### 5.3 UML Domain Class Diagram

```mermaid
classDiagram
    class Database {
        -String _connectionString
        +HashPassword(password) String
        +VerifyPassword(plain, stored) Boolean
        +InitDb() void
        +CreateUser(username, fullName, email, password) UserDto
        +AuthenticateUser(identifier, password) UserDto
        +CreateSession(userId) String
        +GetUserByToken(token) UserDto
        +DeleteSession(token) void
        +ListUsers() List~UserSummaryDto~
        +GetUserHubData(userId) HubDataDto
        +SaveUserHubData(userId, tasks, lectures, exams, timer) void
    }

    class UserDto {
        +long Id
        +String Username
        +String FullName
        +String Email
    }

    class UserSession {
        +String token
        +long user_id
        +String created_at
    }

    class StudentHubStore {
        +String API_BASE
        +String authToken
        +UserDto currentUser
        +getUserScopedKey(baseKey) String
        +loadData(key, fallbackFactory) Array~Object~
        +saveData(key, value) void
        +verifySessionAndLoadData() Promise~Boolean~
        +syncHubDataToBackend() Promise~void~
    }

    class AssignmentTask {
        +String id
        +String title
        +String course
        +String dueDate
        +String priority
        +Boolean completed
        +String notes
        +isTaskOverdue() Boolean
        +isTaskDueToday() Boolean
        +toggleComplete() void
    }

    class LectureSession {
        +String id
        +String subject
        +String day
        +String timeSlot
        +String room
        +String instructor
        +String type
    }

    class ExamRecord {
        +String id
        +String subject
        +String date
        +String time
        +String location
        +String syllabus
        +calculateCountdown() CountdownResult
    }

    class CountdownResult {
        +Boolean expired
        +Number days
        +Number hours
        +Number minutes
        +Number seconds
        +Number totalMs
    }

    class FocusTimerController {
        +Number focusMinutes
        +Number shortBreakMinutes
        +Number longBreakMinutes
        +Number completedSessions
        +Number totalFocusedMinutes
        +String currentMode
        +Number remainingSeconds
        +Boolean isRunning
        +startTimer() void
        +pauseTimer() void
        +resetTimer() void
        +switchMode(newMode) void
        +handleSessionComplete() void
    }

    Database "1" --> "0..*" UserDto : persists
    Database "1" --> "0..*" UserSession : manages
    UserDto "1" -- "0..*" UserSession : owns
    StudentHubStore "1" --> "1" UserDto : active user
    StudentHubStore "1" *-- "0..*" AssignmentTask : manages
    StudentHubStore "1" *-- "0..*" LectureSession : manages
    StudentHubStore "1" *-- "0..*" ExamRecord : manages
    StudentHubStore "1" *-- "1" FocusTimerController : persists
    ExamRecord "1" ..> "1" CountdownResult : computes every 1s
```

---

### 5.4 UML Sequence Diagram — Multi-User Authentication & Workspace Sync

```mermaid
sequenceDiagram
    actor Student as University Student
    participant LoginUI as login.html / index.html
    participant App as app.js (Auth & Sync)
    participant API as Program.cs (ASP.NET Core)
    participant DB as Database.cs (SQLite)

    Student->>LoginUI: Submits username/email & password on #login-form
    LoginUI->>App: Fires form submit event
    App->>API: POST /api/login (JSON credentials)
    API->>DB: AuthenticateUser(identifier, password)
    DB->>DB: SELECT user & VerifyPassword() (FixedTimeEquals SHA-256)
    DB-->>API: UserDto (or null)
    API->>DB: CreateSession(user.Id)
    DB-->>API: Random Bearer token
    API-->>App: 200 OK { token, user }
    App->>App: Saves token & user to localStorage, redirects to index.html

    Note over LoginUI,DB: Protected Page Load (index.html)
    App->>API: GET /api/me (Authorization: Bearer <token>)
    API->>DB: GetUserByToken(token) (SQL JOIN sessions & users)
    DB-->>API: Active UserDto
    API-->>App: 200 OK { user }
    App->>API: GET /api/data (Authorization: Bearer <token>)
    API->>DB: GetUserHubData(user.Id)
    DB-->>API: Isolated tasks, lectures, exams, timer JSON
    API-->>App: 200 OK { has_data, tasks, lectures, exams, timer }
    App->>LoginUI: Renders personalized Dashboard & Navbar user badge

    Note over Student,DB: Signing Out
    Student->>LoginUI: Clicks "Logout" button
    App->>API: POST /api/logout (Authorization: Bearer <token>)
    API->>DB: DeleteSession(token)
    API-->>App: 200 OK
    App->>App: Clears authToken & currentUser from localStorage
    App->>LoginUI: Redirects to login.html
```

---

### 5.5 UML Sequence Diagram — Adding & Filtering an Assignment

```mermaid
sequenceDiagram
    actor Student as University Student
    participant UI as assignments.html (DOM)
    participant App as app.js (Assignments Controller)
    participant Cache as localStorage (User-Scoped)
    participant Backend as ASP.NET Core & SQLite (student_hub.db)

    Student->>UI: Clicks "+ Add Assignment" button
    UI->>App: Triggers click event listener
    App->>UI: Resets form, sets default dueDate, opens #assignment-modal
    Student->>UI: Fills Title, Course, Due Date, Priority, Notes & submits
    UI->>App: Fires form submit event
    App->>App: Validates inputs & generates unique ID
    App->>Cache: saveLocalOnly("studentHub_tasks_v1_<username>", tasks)
    App->>Backend: PUT /api/data (Bearer token + updated user JSON)
    Backend-->>App: 200 OK { message: "Data saved." }
    App->>UI: Closes modal, calls renderAssignments() & showToast()
    UI-->>Student: Displays updated task list & confirmation toast

    Student->>UI: Selects "Overdue Only" filter or types search query
    UI->>App: Fires input / change event
    App->>App: Filters tasks via isTaskOverdue() & keyword match
    App->>UI: Re-renders filtered #assignments-list with escapeHtml()
    UI-->>Student: Displays matching overdue tasks with red highlight
```

---

### 5.6 UML Sequence Diagram — Focus Timer Study Session Lifecycle

```mermaid
sequenceDiagram
    actor Student as University Student
    participant TimerUI as timer.html (SVG Ring & Readout)
    participant TimerCtrl as app.js (FocusTimerController)
    participant Store as localStorage & SQLite (/api/data)
    participant Browser as Web Audio & Notification API

    Student->>TimerUI: Clicks "Start" button
    TimerUI->>TimerCtrl: startTimer()
    TimerCtrl->>Browser: Requests Notification permission (if default)
    loop Every 1000ms while remainingSeconds > 0
        TimerCtrl->>TimerCtrl: remainingSeconds -= 1
        TimerCtrl->>TimerUI: Updates MM:SS text & SVG stroke-dashoffset
    end
    Note over TimerCtrl: remainingSeconds reaches 0
    TimerCtrl->>TimerCtrl: handleSessionComplete()
    TimerCtrl->>TimerCtrl: completedSessions += 1, totalFocusedMinutes += focusMinutes
    TimerCtrl->>Store: saveData() -> user-scoped localStorage + PUT /api/data
    TimerCtrl->>Browser: playNotificationChime() + Notification + window.alert()
    Browser-->>Student: Plays chime & shows session completion alert
    TimerCtrl->>TimerUI: Automatically switches mode to "shortBreak"
```

---

### 5.7 UML State Machine Diagram — Focus Timer & Assignment States

```mermaid
stateDiagram-v2
    [*] --> Idle_Focus : Page Loaded (Default 25:00)

    state "Focus Mode" as FocusGroup {
        Idle_Focus : Ready to Focus
        Running_Focus : Focusing in Progress (Ticking 1s)
        Paused_Focus : Focus Timer Paused

        Idle_Focus --> Running_Focus : Click Start
        Running_Focus --> Paused_Focus : Click Pause
        Paused_Focus --> Running_Focus : Click Start
        Running_Focus --> Idle_Focus : Click Reset
        Paused_Focus --> Idle_Focus : Click Reset
    }

    state "Break Mode (Short / Long)" as BreakGroup {
        Idle_Break : Ready for Break
        Running_Break : Break in Progress (Ticking 1s)
        Paused_Break : Break Timer Paused

        Idle_Break --> Running_Break : Click Start
        Running_Break --> Paused_Break : Click Pause
        Paused_Break --> Running_Break : Click Start
        Running_Break --> Idle_Break : Click Reset
        Paused_Break --> Idle_Break : Click Reset
    }

    Running_Focus --> Idle_Break : Timer hits 00:00 (Increment Session Counter + Alert)
    Running_Break --> Idle_Focus : Break hits 00:00 (Alert & Return to Focus)
    FocusGroup --> BreakGroup : User clicks Short/Long Break Pill
    BreakGroup --> FocusGroup : User clicks Focus Pill
```

---

### 5.8 Entity-Relationship (ER) Data Model Diagram (SQLite Relational Schema & Hub Entities)

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : "authenticates_with"
    USERS ||--|| USER_HUB_DATA : "owns_workspace"
    USER_HUB_DATA ||--o{ ASSIGNMENT_TASK : "stores_in_tasks_json"
    USER_HUB_DATA ||--o{ TIMETABLE_LECTURE : "stores_in_lectures_json"
    USER_HUB_DATA ||--o{ EXAM_RECORD : "stores_in_exams_json"
    USER_HUB_DATA ||--|| TIMER_SETTINGS : "stores_in_timer_json"

    USERS {
        int id PK "AUTOINCREMENT"
        string username UK "Normalized lowercase, NOT NULL"
        string full_name "Display name, NOT NULL"
        string email UK "Normalized lowercase, NOT NULL"
        string password_hash "salt$sha256_digest, NOT NULL"
        timestamp created_at "CURRENT_TIMESTAMP"
    }

    SESSIONS {
        string token PK "32-byte URL-safe Base64 token"
        int user_id FK "References USERS(id) ON DELETE CASCADE"
        timestamp created_at "CURRENT_TIMESTAMP"
    }

    USER_HUB_DATA {
        int user_id PK "FK References USERS(id) ON DELETE CASCADE"
        text tasks_json "JSON array of AssignmentTask"
        text lectures_json "JSON array of LectureSession"
        text exams_json "JSON array of ExamRecord"
        text timer_json "JSON object of TimerSettings"
        timestamp updated_at "CURRENT_TIMESTAMP"
    }

    ASSIGNMENT_TASK {
        string id PK "e.g. task_1"
        string title "Task description"
        string course "Course code and name"
        date dueDate "YYYY-MM-DD"
        string priority "high | medium | low"
        boolean completed "Completion status"
        string notes "Optional details"
    }

    TIMETABLE_LECTURE {
        string id PK "e.g. lec_1"
        string subject "Course title"
        string day "Saturday..Friday"
        string timeSlot "e.g. 09:45 - 11:15"
        string room "Hall or Lab room"
        string instructor "Lecturer or TA name"
        string type "lecture | lab | tutorial"
    }

    EXAM_RECORD {
        string id PK "e.g. exam_1"
        string subject "Exam title"
        date date "YYYY-MM-DD"
        string time "HH:MM (24h)"
        string location "Auditorium or Hall"
        string syllabus "Covered topics"
    }

    TIMER_SETTINGS {
        int focusMinutes "Default 25"
        int shortBreakMinutes "Default 5"
        int longBreakMinutes "Default 15"
        int completedSessions "Cumulative study blocks"
        int totalFocusedMinutes "Cumulative focused minutes"
    }
```

---

## 6. Backend REST API Specification ([Program.cs](./Program.cs))

Start the ASP.NET Core server locally using `dotnet run` (listening on `http://127.0.0.1:5000`).

| Method | Endpoint | Auth Required | Purpose | Status Codes |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/register` | No | Validate and create a new user in SQLite, create a session token, and return `{ message, token, user }`. | `201 Created`, `400 Bad Request` |
| `POST` | `/api/login` | No | Authenticate by username or email + password against salted hash and return `{ message, token, user }`. | `200 OK`, `400 Bad Request`, `401 Unauthorized` |
| `POST` | `/api/logout` | Optional (`Bearer`) | Delete the current session token from the SQLite `sessions` table. | `200 OK` |
| `GET` | `/api/me` | Yes (`Bearer`) | Verify the active Bearer token via SQL JOIN and return `{ user }`. | `200 OK`, `401 Unauthorized` |
| `GET` | `/api/users` | No | List all registered users (public fields only — `id`, `username`, `full_name`, `email`, `created_at`). | `200 OK` |
| `GET` | `/api/data` | Yes (`Bearer`) | Fetch the logged-in user's isolated `tasks`, `lectures`, `exams`, and `timer` JSON from `user_hub_data`. | `200 OK`, `401 Unauthorized` |
| `PUT` | `/api/data` | Yes (`Bearer`) | Insert or update (`ON CONFLICT DO UPDATE`) the logged-in user's hub state in `user_hub_data`. | `200 OK`, `400 Bad Request`, `401 Unauthorized` |
| `GET` | `/` | No | Serve [login.html](./login.html) as the default application entry point. | `200 OK` |
| `GET` | `/{filename}` | No | Serve whitelisted frontend files (`*.html`, `style.css`, `app.js`) while blocking backend `.cs`, `.csproj`, `.py`, and `.db` files. | `200 OK`, `404 Not Found` |

### Pre-Seeded Demo Accounts (`student_hub.db`)

| Full Name | Username | Email | Password |
| :--- | :--- | :--- | :--- |
| Alice Johnson | `alice` | `alice@university.edu` | `password123` |
| Omar Hassan | `omar` | `omar@university.edu` | `password123` |

---

## 7. Requirements Traceability Matrix (RTM)

| Requirement Area | Specification IDs | Implementing Files | Verification Method |
| :--- | :--- | :--- | :--- |
| **Multi-User Login, Registration, Regex Validation, Salted Hashing & SQLite Sync** | `FR-AUTH-01` – `FR-AUTH-05`, `FR-GLB-04`, `NFR-SEC-05`, `NFR-SEC-06` | [login.html](./login.html), [style.css](./style.css), [app.js](./app.js) (`initLoginPage`, `verifySessionAndLoadData`), [Program.cs](./Program.cs), [Database.cs](./Database.cs), [StudentHub.csproj](./StudentHub.csproj) | End-to-end HTTP + SQLite verification against `dotnet run` confirming client/server regex validation (`400`), registration (`201`/`400`), login (`200`/`401`), salted password verification (`FixedTimeEquals`), per-user `/api/data` isolation, logout invalidation (`401`), and `.cs`/`.csproj`/`.py`/`.db` `404` blocking. |
| **6 Interconnected Pages, Session Bar & Strict Separation** | `FR-GLB-01` – `FR-GLB-03`, `NFR-ARCH-01` | [login.html](./login.html), [index.html](./index.html), [assignments.html](./assignments.html), [timetable.html](./timetable.html), [exams.html](./exams.html), [timer.html](./timer.html), [style.css](./style.css), [app.js](./app.js) | Automated scan confirms zero inline `<style>`/`<script>` blocks across all 6 HTML files, working auth guard redirects, user badge + logout bar, and persistent Dark/Light theme. |
| **Dashboard Overview, Today's Tasks, Exams & Quick Actions** | `FR-DSH-01` – `FR-DSH-04` | [index.html](./index.html), [app.js](./app.js) (`initDashboardPage`) | Functional test of personalized heading, stat cards, checkbox toggle with SQLite sync, live exam countdowns, and Quick Add Task/Exam modals. |
| **Assignments CRUD, Complete, Search/Filter & Overdue View** | `FR-ASN-01` – `FR-ASN-05` | [assignments.html](./assignments.html), [app.js](./app.js) (`initAssignmentsPage`) | Functional test of Add/Edit/Delete modal, search bar, status/priority dropdowns, Overdue Alert Banner, and SQLite persistence. |
| **Timetable (Sat–Fri) by Time Slots & Lecture CRUD** | `FR-TMT-01` – `FR-TMT-03` | [timetable.html](./timetable.html), [app.js](./app.js) (`initTimetablePage`) | Verify Saturday–Friday columns, time-slot rows, day filter tabs, Add/Edit/Delete lecture modal, and per-user SQLite sync. |
| **Exams CRUD, Dynamic Countdown & Sorted View** | `FR-EXM-01` – `FR-EXM-04` | [exams.html](./exams.html), [app.js](./app.js) (`initExamsPage`) | Verify 1-second live countdown updates, urgent badge (`< 3 days`), sort selector, Add/Edit/Delete exam modal, and per-user SQLite sync. |
| **Focus Timer Controls, Custom Settings, Counter & Alert** | `FR-TMR-01` – `FR-TMR-04` | [timer.html](./timer.html), [app.js](./app.js) (`initFocusTimerPage`) | Verify Start/Pause/Reset buttons, custom duration form, session counter increment synced to SQLite, and end-of-session chime + alert. |
