/**
 * ============================================================================
 * Student Hub - Core Application Logic (app.js)
 * Architecture: Strict separation of logic (Vanilla JavaScript) from HTML/CSS.
 * Features:
 *   - Persistent state management via localStorage with relative seed data
 *   - Theme toggle (Light / Dark mode) & responsive mobile navigation
 *   - Dashboard (index.html): Academic statistics, Today's Tasks, Upcoming
 *     Exams with live countdowns, and Quick Action modals
 *   - Assignments (assignments.html): Add, Edit, Delete, Toggle Complete,
 *     Search, Filter (status/priority), and Overdue Tasks highlight/view
 *   - Timetable (timetable.html): Weekly schedule (Saturday to Friday)
 *     organized by time slots with Add, Edit, and Delete lecture controls
 *   - Exams (exams.html): Add, Edit, Delete exams, sorted upcoming view,
 *     and live 1-second dynamic countdown timers
 *   - Focus Timer (timer.html): Start, Pause, Reset controls, customizable
 *     Focus & Break durations, session counter, and end-of-session alerts
 * ============================================================================
 */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Storage Keys, API Configuration & Relative Date Helpers
     ------------------------------------------------------------------------ */
  const STORAGE_KEYS = {
    TASKS: 'studentHub_tasks_v1',
    LECTURES: 'studentHub_lectures_v1',
    EXAMS: 'studentHub_exams_v1',
    TIMER: 'studentHub_timer_v1',
    THEME: 'studentHub_theme_v1',
    AUTH_TOKEN: 'studentHub_authToken_v1',
    AUTH_USER: 'studentHub_authUser_v1'
  };

  // Use the same origin when served by ASP.NET Core (e.g., http://127.0.0.1:5000),
  // or fall back to http://127.0.0.1:5000 if opened via file:// or Live Server.
  const API_BASE =
    window.location.protocol === 'file:' ||
    ['5500', '5501', '3000'].includes(window.location.port)
      ? 'http://127.0.0.1:5000'
      : '';

  const DAYS_OF_WEEK = [
    'Saturday',
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday'
  ];

  const DEFAULT_TIME_SLOTS = [
    '08:00 - 09:30',
    '09:45 - 11:15',
    '11:30 - 13:00',
    '13:30 - 15:00',
    '15:15 - 16:45',
    '17:00 - 18:30'
  ];

  /**
   * Returns a YYYY-MM-DD string offset by `daysOffset` from today's local date.
   */
  function getRelativeDateString(daysOffset) {
    const d = new Date();
    d.setDate(d.getDate() + daysOffset);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function generateId(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  /* ------------------------------------------------------------------------
     2. Default Seed Data (Ensures Rich Initial Experience)
     ------------------------------------------------------------------------ */
  function getInitialTasks() {
    return [
      {
        id: 'task_1',
        title: 'Submit Web Architecture Prototype (Student Hub)',
        course: 'CS304 - Web Engineering',
        dueDate: getRelativeDateString(0), // Due Today
        priority: 'high',
        completed: false,
        notes: 'Ensure 5 interconnected HTML pages, style.css, and app.js.'
      },
      {
        id: 'task_2',
        title: 'Review Relational Algebra & SQL Joins Worksheet',
        course: 'CS210 - Database Systems',
        dueDate: getRelativeDateString(0), // Due Today
        priority: 'medium',
        completed: false,
        notes: 'Complete practice queries 1 through 12.'
      },
      {
        id: 'task_3',
        title: 'Lab 4 Report: Operating System Process Scheduling',
        course: 'CS301 - Operating Systems',
        dueDate: getRelativeDateString(-2), // Overdue
        priority: 'high',
        completed: false,
        notes: 'Compare Round Robin and Shortest Job First metrics.'
      },
      {
        id: 'task_4',
        title: 'Read Chapter 6: Dynamic Programming & Memoization',
        course: 'CS202 - Design & Analysis of Algorithms',
        dueDate: getRelativeDateString(3),
        priority: 'medium',
        completed: false,
        notes: 'Prepare notes for next week tutorial.'
      },
      {
        id: 'task_5',
        title: 'Set up Git Repository & Project Directory Structure',
        course: 'CS304 - Web Engineering',
        dueDate: getRelativeDateString(-4),
        priority: 'low',
        completed: true,
        notes: 'Completed initial setup.'
      }
    ];
  }

  function getInitialLectures() {
    return [
      {
        id: 'lec_1',
        subject: 'CS304 - Web Engineering',
        day: 'Saturday',
        timeSlot: '09:45 - 11:15',
        room: 'Hall B-201',
        instructor: 'Dr. Sarah Mitchell',
        type: 'lecture'
      },
      {
        id: 'lec_2',
        subject: 'CS304 - Web Lab',
        day: 'Saturday',
        timeSlot: '11:30 - 13:00',
        room: 'Lab C-105',
        instructor: 'Eng. Omar Hassan',
        type: 'lab'
      },
      {
        id: 'lec_3',
        subject: 'CS210 - Database Systems',
        day: 'Sunday',
        timeSlot: '08:00 - 09:30',
        room: 'Hall A-102',
        instructor: 'Prof. David Chen',
        type: 'lecture'
      },
      {
        id: 'lec_4',
        subject: 'CS202 - Algorithms',
        day: 'Monday',
        timeSlot: '09:45 - 11:15',
        room: 'Hall A-305',
        instructor: 'Dr. Elena Rostova',
        type: 'lecture'
      },
      {
        id: 'lec_5',
        subject: 'CS301 - Operating Systems',
        day: 'Tuesday',
        timeSlot: '11:30 - 13:00',
        room: 'Hall B-110',
        instructor: 'Dr. Tariq Mansour',
        type: 'lecture'
      },
      {
        id: 'lec_6',
        subject: 'CS202 - Algorithms Tutorial',
        day: 'Wednesday',
        timeSlot: '13:30 - 15:00',
        room: 'Room D-204',
        instructor: 'TA Nadia Karim',
        type: 'tutorial'
      },
      {
        id: 'lec_7',
        subject: 'CS210 - Database Lab',
        day: 'Thursday',
        timeSlot: '09:45 - 11:15',
        room: 'Lab C-102',
        instructor: 'Eng. Yusuf Saleh',
        type: 'lab'
      }
    ];
  }

  function getInitialExams() {
    return [
      {
        id: 'exam_1',
        subject: 'CS304 - Web Engineering Midterm',
        date: getRelativeDateString(2),
        time: '10:00',
        location: 'Main Auditorium A',
        syllabus: 'HTML5 Semantics, CSS Grid/Flexbox, DOM Manipulation'
      },
      {
        id: 'exam_2',
        subject: 'CS210 - Database Systems Quiz 2',
        date: getRelativeDateString(5),
        time: '12:30',
        location: 'Hall B-204',
        syllabus: 'ER Modeling, Normalization (1NF-BCNF), SQL Joins'
      },
      {
        id: 'exam_3',
        subject: 'CS202 - Algorithms Final Assessment',
        date: getRelativeDateString(14),
        time: '09:00',
        location: 'Examination Hall 3',
        syllabus: 'Divide & Conquer, Greedy Algorithms, Dynamic Programming, Graphs'
      },
      {
        id: 'exam_4',
        subject: 'CS301 - Operating Systems Practical Exam',
        date: getRelativeDateString(9),
        time: '14:00',
        location: 'Computer Lab C-101',
        syllabus: 'Process Synchronization, Deadlocks, Memory Paging'
      }
    ];
  }

  function getInitialTimerSettings() {
    return {
      focusMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      completedSessions: 3,
      totalFocusedMinutes: 75
    };
  }

  /* ------------------------------------------------------------------------
     3. Multi-User State Loaders, Savers & SQLite Backend Sync
     ------------------------------------------------------------------------ */
  let authToken = null;
  let currentUser = null;

  let tasks = [];
  let lectures = [];
  let exams = [];
  let timerSettings = getInitialTimerSettings();

  /**
   * Appends the logged-in username to localStorage keys so multiple users
   * sharing the same browser never overwrite each other's cached data.
   */
  function getUserScopedKey(baseKey) {
    if (currentUser && currentUser.username) {
      return `${baseKey}_${currentUser.username}`;
    }
    return baseKey;
  }

  function loadData(key, fallbackFactory) {
    const scopedKey = getUserScopedKey(key);
    try {
      const raw = localStorage.getItem(scopedKey);
      if (!raw) {
        const seed = fallbackFactory();
        localStorage.setItem(scopedKey, JSON.stringify(seed));
        return seed;
      }
      return JSON.parse(raw);
    } catch (err) {
      console.warn('localStorage error, using in-memory fallback:', err);
      return fallbackFactory();
    }
  }

  function saveLocalOnly(key, value) {
    const scopedKey = getUserScopedKey(key);
    try {
      localStorage.setItem(scopedKey, JSON.stringify(value));
    } catch (err) {
      console.warn('Could not persist to localStorage:', err);
    }
  }

  function loadAllLocalUserData() {
    tasks = loadData(STORAGE_KEYS.TASKS, getInitialTasks);
    lectures = loadData(STORAGE_KEYS.LECTURES, getInitialLectures);
    exams = loadData(STORAGE_KEYS.EXAMS, getInitialExams);
    timerSettings = loadData(STORAGE_KEYS.TIMER, getInitialTimerSettings);
  }

  function saveAllLocalUserData() {
    saveLocalOnly(STORAGE_KEYS.TASKS, tasks);
    saveLocalOnly(STORAGE_KEYS.LECTURES, lectures);
    saveLocalOnly(STORAGE_KEYS.EXAMS, exams);
    saveLocalOnly(STORAGE_KEYS.TIMER, timerSettings);
  }

  /**
   * Sends the logged-in user's full hub state to the ASP.NET Core backend so it is saved in SQLite.
   */
  async function syncHubDataToBackend() {
    if (!authToken) return;
    try {
      await fetch(`${API_BASE}/api/data`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`
        },
        body: JSON.stringify({
          tasks,
          lectures,
          exams,
          timer: timerSettings
        })
      });
    } catch (err) {
      console.warn('Could not sync data to ASP.NET Core backend:', err);
    }
  }

  function saveData(key, value) {
    saveLocalOnly(key, value);
    syncHubDataToBackend();
  }

  function saveAuthSession(token, user) {
    authToken = token;
    currentUser = user;
    try {
      localStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token);
      localStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
    } catch (err) {
      console.warn('Could not save auth session:', err);
    }
  }

  function loadStoredAuthSession() {
    try {
      authToken = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      const rawUser = localStorage.getItem(STORAGE_KEYS.AUTH_USER);
      currentUser = rawUser ? JSON.parse(rawUser) : null;
    } catch (err) {
      authToken = null;
      currentUser = null;
    }
  }

  function clearAuthSession() {
    authToken = null;
    currentUser = null;
    try {
      localStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN);
      localStorage.removeItem(STORAGE_KEYS.AUTH_USER);
    } catch (err) {
      // Ignore storage errors on clear
    }
  }

  /**
   * Checks the stored session token against GET /api/me and fetches this
   * user's saved hub data from SQLite via GET /api/data.
   */
  async function verifySessionAndLoadData() {
    try {
      const meResponse = await fetch(`${API_BASE}/api/me`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });

      if (meResponse.status === 401) {
        clearAuthSession();
        window.location.replace('login.html');
        return false;
      }

      if (meResponse.ok) {
        const meData = await meResponse.json();
        if (meData.user) {
          saveAuthSession(authToken, meData.user);
        }
      }

      const dataResponse = await fetch(`${API_BASE}/api/data`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });

      if (dataResponse.ok) {
        const payload = await dataResponse.json();
        if (payload.has_data) {
          tasks = Array.isArray(payload.tasks) ? payload.tasks : [];
          lectures = Array.isArray(payload.lectures) ? payload.lectures : [];
          exams = Array.isArray(payload.exams) ? payload.exams : [];
          timerSettings = payload.timer || getInitialTimerSettings();
          saveAllLocalUserData();
        } else {
          // Brand-new account: seed initial data locally and save it to SQLite
          loadAllLocalUserData();
          await syncHubDataToBackend();
        }
        return true;
      }
    } catch (err) {
      console.warn('Backend unreachable, using cached local user data:', err);
    }

    loadAllLocalUserData();
    return true;
  }

  /**
   * Displays the active user's name in the header and wires up the Logout button.
   */
  function initUserNavbar() {
    if (!currentUser) return;

    const userBox = document.getElementById('nav-user-box');
    const userBadge = document.getElementById('nav-user-badge');
    const logoutBtn = document.getElementById('btn-logout');

    if (userBadge) {
      userBadge.textContent = `👤 ${currentUser.full_name}`;
      userBadge.title = `Signed in as ${currentUser.full_name} (@${currentUser.username})`;
    }
    if (userBox) {
      userBox.classList.remove('hidden');
    }

    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        if (authToken) {
          try {
            await fetch(`${API_BASE}/api/logout`, {
              method: 'POST',
              headers: { Authorization: `Bearer ${authToken}` }
            });
          } catch (err) {
            // Proceed with local logout even if server is unreachable
          }
        }
        clearAuthSession();
        window.location.href = 'login.html';
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. Shared UI Utilities (Toast, Theme, Navigation, Date Formatting)
     ------------------------------------------------------------------------ */
  function showToast(message) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    container.appendChild(toast);

    setTimeout(() => {
      toast.remove();
    }, 3200);
  }

  function isTaskOverdue(task) {
    if (task.completed) return false;
    const today = getRelativeDateString(0);
    return task.dueDate < today;
  }

  function isTaskDueToday(task) {
    const today = getRelativeDateString(0);
    return task.dueDate === today;
  }

  function formatReadableDate(dateStr) {
    if (!dateStr) return 'No date';
    const today = getRelativeDateString(0);
    const tomorrow = getRelativeDateString(1);
    const yesterday = getRelativeDateString(-1);

    if (dateStr === today) return 'Today';
    if (dateStr === tomorrow) return 'Tomorrow';
    if (dateStr === yesterday) return 'Yesterday';

    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function calculateCountdown(dateStr, timeStr) {
    const targetIso = `${dateStr}T${timeStr || '09:00'}:00`;
    const targetTime = new Date(targetIso).getTime();
    const now = Date.now();
    const diff = targetTime - now;

    if (Number.isNaN(targetTime) || diff <= 0) {
      return { expired: true, days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: diff };
    }

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    return { expired: false, days, hours, minutes, seconds, totalMs: diff };
  }

  function initThemeAndNavigation() {
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);

    const themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
      themeBtn.textContent = savedTheme === 'dark' ? '☀️' : '🌙';
      themeBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem(STORAGE_KEYS.THEME, next);
        themeBtn.textContent = next === 'dark' ? '☀️' : '🌙';
      });
    }

    const mobileMenuBtn = document.getElementById('mobile-menu-toggle');
    const primaryNav = document.getElementById('primary-nav');
    if (mobileMenuBtn && primaryNav) {
      mobileMenuBtn.addEventListener('click', () => {
        const isOpen = primaryNav.classList.toggle('open');
        mobileMenuBtn.setAttribute('aria-expanded', String(isOpen));
      });
    }
  }

  /* ------------------------------------------------------------------------
     5. Page 1: Dashboard Logic (index.html)
     ------------------------------------------------------------------------ */
  function initDashboardPage() {
    const dashboardRoot = document.getElementById('dashboard-page');
    if (!dashboardRoot) return;

    const dashboardHeading = document.getElementById('dashboard-heading');
    if (dashboardHeading && currentUser && currentUser.full_name) {
      dashboardHeading.textContent = `Academic Dashboard — ${currentUser.full_name}`;
    }

    function renderDashboard() {
      // 1. Academic Statistics
      const totalTasks = tasks.length;
      const completedTasks = tasks.filter((t) => t.completed).length;
      const pendingTasks = totalTasks - completedTasks;
      const overdueTasks = tasks.filter(isTaskOverdue).length;
      const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

      const upcomingExamsList = [...exams]
        .filter((ex) => !calculateCountdown(ex.date, ex.time).expired)
        .sort((a, b) => new Date(`${a.date}T${a.time || '09:00'}`) - new Date(`${b.date}T${b.time || '09:00'}`));

      const statCompletion = document.getElementById('stat-completion-rate');
      const statProgressFill = document.getElementById('stat-progress-fill');
      const statCompletedSub = document.getElementById('stat-completed-sub');
      const statPendingCount = document.getElementById('stat-pending-count');
      const statOverdueSub = document.getElementById('stat-overdue-sub');
      const statUpcomingExams = document.getElementById('stat-upcoming-exams');
      const statFocusSessions = document.getElementById('stat-focus-sessions');
      const statFocusMinutes = document.getElementById('stat-focus-minutes');

      if (statCompletion) statCompletion.textContent = `${completionRate}%`;
      if (statProgressFill) statProgressFill.style.width = `${completionRate}%`;
      if (statCompletedSub) statCompletedSub.textContent = `${completedTasks} of ${totalTasks} tasks completed`;
      if (statPendingCount) statPendingCount.textContent = String(pendingTasks);
      if (statOverdueSub) {
        statOverdueSub.textContent = overdueTasks > 0 ? `${overdueTasks} overdue right now` : 'All caught up!';
      }
      if (statUpcomingExams) statUpcomingExams.textContent = String(upcomingExamsList.length);
      if (statFocusSessions) statFocusSessions.textContent = String(timerSettings.completedSessions || 0);
      if (statFocusMinutes) {
        statFocusMinutes.textContent = `${timerSettings.totalFocusedMinutes || 0} mins logged`;
      }

      // 2. Today's Tasks (Plus Overdue Priority Items)
      const todaysContainer = document.getElementById('dashboard-today-tasks');
      if (todaysContainer) {
        const todayAndUrgent = tasks.filter((t) => isTaskDueToday(t) || (!t.completed && isTaskOverdue(t)));
        if (todayAndUrgent.length === 0) {
          todaysContainer.innerHTML = `
            <div class="empty-state">
              <p>🎉 No tasks due today! Use <strong>Quick Add Task</strong> above to schedule new work.</p>
            </div>
          `;
        } else {
          todaysContainer.innerHTML = todayAndUrgent
            .map((task) => {
              const overdue = isTaskOverdue(task);
              return `
                <article class="task-item ${task.completed ? 'completed' : ''} ${overdue ? 'overdue' : ''}" data-id="${escapeHtml(task.id)}">
                  <div class="task-checkbox-wrap">
                    <input type="checkbox" class="task-check" data-action="toggle-task" data-id="${escapeHtml(task.id)}" ${task.completed ? 'checked' : ''} aria-label="Mark ${escapeHtml(task.title)} as completed">
                    <div class="task-content">
                      <span class="task-title">${escapeHtml(task.title)}</span>
                      <div class="task-meta">
                        <span>📚 ${escapeHtml(task.course)}</span>
                        <span>📅 ${formatReadableDate(task.dueDate)}</span>
                        <span class="badge badge-${escapeHtml(task.priority)}">${escapeHtml(task.priority)}</span>
                        ${overdue ? '<span class="badge badge-overdue">Overdue</span>' : ''}
                      </div>
                    </div>
                  </div>
                </article>
              `;
            })
            .join('');
        }
      }

      // 3. Upcoming Exams with Visual Countdown
      const examsContainer = document.getElementById('dashboard-upcoming-exams');
      if (examsContainer) {
        const topExams = upcomingExamsList.slice(0, 3);
        if (topExams.length === 0) {
          examsContainer.innerHTML = `
            <div class="empty-state">
              <p>No upcoming exams scheduled. Use <strong>Quick Add Exam</strong> to add one.</p>
            </div>
          `;
        } else {
          examsContainer.innerHTML = topExams
            .map((exam) => {
              const cd = calculateCountdown(exam.date, exam.time);
              const isUrgent = cd.days < 3;
              return `
                <article class="exam-card ${isUrgent ? 'urgent' : 'upcoming'}" data-exam-id="${escapeHtml(exam.id)}" data-date="${escapeHtml(exam.date)}" data-time="${escapeHtml(exam.time)}">
                  <div>
                    <div class="exam-card-header">
                      <h3>${escapeHtml(exam.subject)}</h3>
                      <span class="badge ${isUrgent ? 'badge-high' : 'badge-low'}">${formatReadableDate(exam.date)}</span>
                    </div>
                    <p class="exam-meta-line">
                      🕒 ${escapeHtml(exam.time)} &bull; 📍 ${escapeHtml(exam.location)}
                    </p>
                  </div>
                  <div class="countdown-boxes" data-countdown-target="${escapeHtml(exam.date)}T${escapeHtml(exam.time || '09:00')}:00">
                    <div class="countdown-unit">
                      <span class="unit-num cd-days">${String(cd.days).padStart(2, '0')}</span>
                      <span class="unit-label">Days</span>
                    </div>
                    <div class="countdown-unit">
                      <span class="unit-num cd-hours">${String(cd.hours).padStart(2, '0')}</span>
                      <span class="unit-label">Hours</span>
                    </div>
                    <div class="countdown-unit">
                      <span class="unit-num cd-mins">${String(cd.minutes).padStart(2, '0')}</span>
                      <span class="unit-label">Mins</span>
                    </div>
                    <div class="countdown-unit">
                      <span class="unit-num cd-secs">${String(cd.seconds).padStart(2, '0')}</span>
                      <span class="unit-label">Secs</span>
                    </div>
                  </div>
                </article>
              `;
            })
            .join('');
        }
      }
    }

    // Event delegation for toggling task completion directly from Dashboard
    dashboardRoot.addEventListener('change', (e) => {
      const target = e.target;
      if (target.matches('[data-action="toggle-task"]')) {
        const taskId = target.getAttribute('data-id');
        const task = tasks.find((t) => t.id === taskId);
        if (task) {
          task.completed = target.checked;
          saveData(STORAGE_KEYS.TASKS, tasks);
          renderDashboard();
          showToast(task.completed ? 'Task marked as completed!' : 'Task marked as pending.');
        }
      }
    });

    // Quick Actions Modal Handlers (Quick Add Task & Quick Add Exam)
    const quickTaskModal = document.getElementById('quick-task-modal');
    const quickExamModal = document.getElementById('quick-exam-modal');

    const openTaskBtn = document.getElementById('btn-quick-add-task');
    const openExamBtn = document.getElementById('btn-quick-add-exam');

    if (openTaskBtn && quickTaskModal) {
      openTaskBtn.addEventListener('click', () => {
        const dueInput = document.getElementById('quick-task-due');
        if (dueInput && !dueInput.value) dueInput.value = getRelativeDateString(0);
        quickTaskModal.classList.add('open');
      });
    }

    if (openExamBtn && quickExamModal) {
      openExamBtn.addEventListener('click', () => {
        const dateInput = document.getElementById('quick-exam-date');
        if (dateInput && !dateInput.value) dateInput.value = getRelativeDateString(7);
        quickExamModal.classList.add('open');
      });
    }

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modalId = btn.getAttribute('data-close-modal');
        const modal = document.getElementById(modalId);
        if (modal) modal.classList.remove('open');
      });
    });

    const quickTaskForm = document.getElementById('quick-task-form');
    if (quickTaskForm) {
      quickTaskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const title = document.getElementById('quick-task-title').value.trim();
        const course = document.getElementById('quick-task-course').value.trim();
        const dueDate = document.getElementById('quick-task-due').value;
        const priority = document.getElementById('quick-task-priority').value;

        if (!title || !dueDate) return;

        tasks.unshift({
          id: generateId('task'),
          title,
          course: course || 'General Study',
          dueDate,
          priority,
          completed: false,
          notes: ''
        });
        saveData(STORAGE_KEYS.TASKS, tasks);
        quickTaskForm.reset();
        quickTaskModal.classList.remove('open');
        renderDashboard();
        showToast('New task added to your hub!');
      });
    }

    const quickExamForm = document.getElementById('quick-exam-form');
    if (quickExamForm) {
      quickExamForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const subject = document.getElementById('quick-exam-subject').value.trim();
        const date = document.getElementById('quick-exam-date').value;
        const time = document.getElementById('quick-exam-time').value || '09:00';
        const location = document.getElementById('quick-exam-location').value.trim();

        if (!subject || !date) return;

        exams.push({
          id: generateId('exam'),
          subject,
          date,
          time,
          location: location || 'TBA',
          syllabus: ''
        });
        saveData(STORAGE_KEYS.EXAMS, exams);
        quickExamForm.reset();
        quickExamModal.classList.remove('open');
        renderDashboard();
        showToast('New exam added to tracker!');
      });
    }

    renderDashboard();
    startLiveCountdownTicker();
  }

  /* ------------------------------------------------------------------------
     6. Page 2: Assignments Page Logic (assignments.html)
     ------------------------------------------------------------------------ */
  function initAssignmentsPage() {
    const assignmentsRoot = document.getElementById('assignments-page');
    if (!assignmentsRoot) return;

    const searchInput = document.getElementById('task-search-input');
    const statusFilter = document.getElementById('task-status-filter');
    const priorityFilter = document.getElementById('task-priority-filter');
    const sortSelect = document.getElementById('task-sort-select');
    const tasksListEl = document.getElementById('assignments-list');
    const overdueSection = document.getElementById('overdue-alert-section');
    const overdueCountEl = document.getElementById('overdue-banner-count');
    const overdueQuickBtn = document.getElementById('btn-filter-overdue');

    const taskModal = document.getElementById('assignment-modal');
    const taskForm = document.getElementById('assignment-form');
    const modalTitle = document.getElementById('assignment-modal-title');
    const openNewTaskBtn = document.getElementById('btn-open-task-modal');

    function renderAssignments() {
      const query = (searchInput ? searchInput.value : '').trim().toLowerCase();
      const statusVal = statusFilter ? statusFilter.value : 'all';
      const priorityVal = priorityFilter ? priorityFilter.value : 'all';
      const sortVal = sortSelect ? sortSelect.value : 'dueDate';

      // Overdue alert banner update
      const overdueItems = tasks.filter(isTaskOverdue);
      if (overdueSection && overdueCountEl) {
        if (overdueItems.length > 0) {
          overdueSection.classList.remove('hidden');
          overdueCountEl.textContent = String(overdueItems.length);
        } else {
          overdueSection.classList.add('hidden');
        }
      }

      const filtered = tasks.filter((task) => {
        const matchesQuery =
          !query ||
          task.title.toLowerCase().includes(query) ||
          task.course.toLowerCase().includes(query) ||
          (task.notes && task.notes.toLowerCase().includes(query));

        let matchesStatus = true;
        if (statusVal === 'pending') matchesStatus = !task.completed;
        else if (statusVal === 'completed') matchesStatus = task.completed;
        else if (statusVal === 'overdue') matchesStatus = isTaskOverdue(task);

        const matchesPriority = priorityVal === 'all' || task.priority === priorityVal;
        return matchesQuery && matchesStatus && matchesPriority;
      });

      const priorityRank = { high: 1, medium: 2, low: 3 };
      filtered.sort((a, b) => {
        if (sortVal === 'priority') {
          return (priorityRank[a.priority] || 9) - (priorityRank[b.priority] || 9);
        }
        return a.dueDate.localeCompare(b.dueDate);
      });

      if (filtered.length === 0) {
        tasksListEl.innerHTML = `
          <div class="empty-state">
            <p>No assignments match your current filter criteria.</p>
          </div>
        `;
        return;
      }

      tasksListEl.innerHTML = filtered
        .map((task) => {
          const overdue = isTaskOverdue(task);
          return `
            <article class="task-item ${task.completed ? 'completed' : ''} ${overdue ? 'overdue' : ''}" data-id="${escapeHtml(task.id)}">
              <div class="task-checkbox-wrap">
                <input type="checkbox" class="task-check" data-action="toggle" data-id="${escapeHtml(task.id)}" ${task.completed ? 'checked' : ''} aria-label="Mark ${escapeHtml(task.title)} as completed">
                <div class="task-content">
                  <span class="task-title">${escapeHtml(task.title)}</span>
                  <div class="task-meta">
                    <span>📚 ${escapeHtml(task.course)}</span>
                    <span>📅 Due: <strong>${formatReadableDate(task.dueDate)}</strong> (${escapeHtml(task.dueDate)})</span>
                    <span class="badge badge-${escapeHtml(task.priority)}">${escapeHtml(task.priority)} Priority</span>
                    ${task.completed ? '<span class="badge badge-completed">Completed</span>' : ''}
                    ${overdue ? '<span class="badge badge-overdue">⚠️ Overdue</span>' : ''}
                  </div>
                  ${task.notes ? `<p class="task-notes-line">${escapeHtml(task.notes)}</p>` : ''}
                </div>
              </div>
              <div class="task-actions">
                <button type="button" class="btn btn-secondary btn-sm" data-action="edit" data-id="${escapeHtml(task.id)}">✏️ Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-action="delete" data-id="${escapeHtml(task.id)}">🗑️ Delete</button>
              </div>
            </article>
          `;
        })
        .join('');
    }

    if (searchInput) searchInput.addEventListener('input', renderAssignments);
    if (statusFilter) statusFilter.addEventListener('change', renderAssignments);
    if (priorityFilter) priorityFilter.addEventListener('change', renderAssignments);
    if (sortSelect) sortSelect.addEventListener('change', renderAssignments);

    if (overdueQuickBtn && statusFilter) {
      overdueQuickBtn.addEventListener('click', () => {
        statusFilter.value = statusFilter.value === 'overdue' ? 'all' : 'overdue';
        renderAssignments();
      });
    }

    if (openNewTaskBtn && taskModal) {
      openNewTaskBtn.addEventListener('click', () => {
        taskForm.reset();
        document.getElementById('task-edit-id').value = '';
        document.getElementById('task-due-input').value = getRelativeDateString(1);
        modalTitle.textContent = 'Add New Assignment';
        taskModal.classList.add('open');
      });
    }

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = document.getElementById(btn.getAttribute('data-close-modal'));
        if (modal) modal.classList.remove('open');
      });
    });

    if (taskForm) {
      taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const editId = document.getElementById('task-edit-id').value;
        const title = document.getElementById('task-title-input').value.trim();
        const course = document.getElementById('task-course-input').value.trim();
        const dueDate = document.getElementById('task-due-input').value;
        const priority = document.getElementById('task-priority-input').value;
        const notes = document.getElementById('task-notes-input').value.trim();

        if (!title || !dueDate) return;

        if (editId) {
          const existing = tasks.find((t) => t.id === editId);
          if (existing) {
            existing.title = title;
            existing.course = course || 'General';
            existing.dueDate = dueDate;
            existing.priority = priority;
            existing.notes = notes;
            showToast('Assignment updated successfully!');
          }
        } else {
          tasks.unshift({
            id: generateId('task'),
            title,
            course: course || 'General',
            dueDate,
            priority,
            completed: false,
            notes
          });
          showToast('New assignment added!');
        }

        saveData(STORAGE_KEYS.TASKS, tasks);
        taskModal.classList.remove('open');
        renderAssignments();
      });
    }

    tasksListEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');

      if (action === 'delete') {
        tasks = tasks.filter((t) => t.id !== id);
        saveData(STORAGE_KEYS.TASKS, tasks);
        renderAssignments();
        showToast('Assignment deleted.');
      } else if (action === 'edit') {
        const task = tasks.find((t) => t.id === id);
        if (!task) return;
        document.getElementById('task-edit-id').value = task.id;
        document.getElementById('task-title-input').value = task.title;
        document.getElementById('task-course-input').value = task.course;
        document.getElementById('task-due-input').value = task.dueDate;
        document.getElementById('task-priority-input').value = task.priority;
        document.getElementById('task-notes-input').value = task.notes || '';
        modalTitle.textContent = 'Edit Assignment';
        taskModal.classList.add('open');
      }
    });

    tasksListEl.addEventListener('change', (e) => {
      const check = e.target.closest('input[data-action="toggle"]');
      if (!check) return;
      const id = check.getAttribute('data-id');
      const task = tasks.find((t) => t.id === id);
      if (task) {
        task.completed = check.checked;
        saveData(STORAGE_KEYS.TASKS, tasks);
        renderAssignments();
        showToast(task.completed ? 'Task completed!' : 'Task marked active.');
      }
    });

    renderAssignments();
  }

  /* ------------------------------------------------------------------------
     7. Page 3: Timetable Page Logic (timetable.html)
     ------------------------------------------------------------------------ */
  function initTimetablePage() {
    const timetableRoot = document.getElementById('timetable-page');
    if (!timetableRoot) return;

    const tbody = document.getElementById('timetable-body');
    const theadRow = document.getElementById('timetable-head-row');
    const dayTabsContainer = document.getElementById('day-filter-tabs');
    const lectureModal = document.getElementById('lecture-modal');
    const lectureForm = document.getElementById('lecture-form');
    const modalTitle = document.getElementById('lecture-modal-title');
    const openAddLectureBtn = document.getElementById('btn-open-lecture-modal');

    let selectedDayFilter = 'all';

    function renderTimetable() {
      const visibleDays =
        selectedDayFilter === 'all'
          ? DAYS_OF_WEEK
          : DAYS_OF_WEEK.filter((d) => d === selectedDayFilter);

      // Render Header Columns
      theadRow.innerHTML =
        '<th>Time Slot</th>' +
        visibleDays.map((day) => `<th>${escapeHtml(day)}</th>`).join('');

      // Collect all distinct time slots (default slots + any custom slot)
      const slotSet = new Set(DEFAULT_TIME_SLOTS);
      lectures.forEach((lec) => {
        if (lec.timeSlot) slotSet.add(lec.timeSlot);
      });
      const sortedSlots = Array.from(slotSet).sort();

      tbody.innerHTML = sortedSlots
        .map((slot) => {
          const dayCells = visibleDays
            .map((day) => {
              const matching = lectures.filter(
                (lec) => lec.day === day && lec.timeSlot === slot
              );
              const cardsHtml = matching
                .map(
                  (lec) => `
                  <div class="lecture-card type-${escapeHtml(lec.type || 'lecture')}" data-id="${escapeHtml(lec.id)}">
                    <span class="lecture-title">${escapeHtml(lec.subject)}</span>
                    <span class="lecture-details">📍 ${escapeHtml(lec.room)} &bull; 👤 ${escapeHtml(lec.instructor)}</span>
                    <div class="lecture-actions">
                      <button type="button" class="btn btn-secondary btn-sm" data-action="edit-lecture" data-id="${escapeHtml(lec.id)}">Edit</button>
                      <button type="button" class="btn btn-danger btn-sm" data-action="delete-lecture" data-id="${escapeHtml(lec.id)}">Del</button>
                    </div>
                  </div>
                `
                )
                .join('');
              return `<td>${cardsHtml}</td>`;
            })
            .join('');

          return `
            <tr>
              <td class="time-slot-cell">${escapeHtml(slot)}</td>
              ${dayCells}
            </tr>
          `;
        })
        .join('');
    }

    if (dayTabsContainer) {
      dayTabsContainer.addEventListener('click', (e) => {
        const btn = e.target.closest('.day-tab');
        if (!btn) return;
        dayTabsContainer.querySelectorAll('.day-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        selectedDayFilter = btn.getAttribute('data-day');
        renderTimetable();
      });
    }

    if (openAddLectureBtn && lectureModal) {
      openAddLectureBtn.addEventListener('click', () => {
        lectureForm.reset();
        document.getElementById('lecture-edit-id').value = '';
        modalTitle.textContent = 'Add Class / Lecture';
        lectureModal.classList.add('open');
      });
    }

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = document.getElementById(btn.getAttribute('data-close-modal'));
        if (modal) modal.classList.remove('open');
      });
    });

    if (lectureForm) {
      lectureForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const editId = document.getElementById('lecture-edit-id').value;
        const subject = document.getElementById('lecture-subject-input').value.trim();
        const day = document.getElementById('lecture-day-input').value;
        const timeSlot = document.getElementById('lecture-slot-input').value;
        const room = document.getElementById('lecture-room-input').value.trim();
        const instructor = document.getElementById('lecture-instructor-input').value.trim();
        const type = document.getElementById('lecture-type-input').value;

        if (!subject || !day || !timeSlot) return;

        if (editId) {
          const existing = lectures.find((l) => l.id === editId);
          if (existing) {
            existing.subject = subject;
            existing.day = day;
            existing.timeSlot = timeSlot;
            existing.room = room || 'TBA';
            existing.instructor = instructor || 'Staff';
            existing.type = type;
            showToast('Lecture updated in timetable!');
          }
        } else {
          lectures.push({
            id: generateId('lec'),
            subject,
            day,
            timeSlot,
            room: room || 'TBA',
            instructor: instructor || 'Staff',
            type
          });
          showToast('Lecture added to timetable!');
        }

        saveData(STORAGE_KEYS.LECTURES, lectures);
        lectureModal.classList.remove('open');
        renderTimetable();
      });
    }

    tbody.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');

      if (action === 'delete-lecture') {
        lectures = lectures.filter((l) => l.id !== id);
        saveData(STORAGE_KEYS.LECTURES, lectures);
        renderTimetable();
        showToast('Lecture removed from timetable.');
      } else if (action === 'edit-lecture') {
        const lec = lectures.find((l) => l.id === id);
        if (!lec) return;
        document.getElementById('lecture-edit-id').value = lec.id;
        document.getElementById('lecture-subject-input').value = lec.subject;
        document.getElementById('lecture-day-input').value = lec.day;
        document.getElementById('lecture-slot-input').value = lec.timeSlot;
        document.getElementById('lecture-room-input').value = lec.room;
        document.getElementById('lecture-instructor-input').value = lec.instructor;
        document.getElementById('lecture-type-input').value = lec.type || 'lecture';
        modalTitle.textContent = 'Edit Class / Lecture';
        lectureModal.classList.add('open');
      }
    });

    renderTimetable();
  }

  /* ------------------------------------------------------------------------
     8. Page 4: Exams Tracker Logic (exams.html)
     ------------------------------------------------------------------------ */
  function initExamsPage() {
    const examsRoot = document.getElementById('exams-page');
    if (!examsRoot) return;

    const examsGrid = document.getElementById('exams-grid-container');
    const sortSelect = document.getElementById('exams-sort-select');
    const examModal = document.getElementById('exam-modal');
    const examForm = document.getElementById('exam-form');
    const modalTitle = document.getElementById('exam-modal-title');
    const openAddExamBtn = document.getElementById('btn-open-exam-modal');

    function renderExams() {
      const sortMode = sortSelect ? sortSelect.value : 'nearest';

      const sorted = [...exams].sort((a, b) => {
        const timeA = new Date(`${a.date}T${a.time || '09:00'}`).getTime();
        const timeB = new Date(`${b.date}T${b.time || '09:00'}`).getTime();
        if (sortMode === 'subject') {
          return a.subject.localeCompare(b.subject);
        }
        if (sortMode === 'furthest') {
          return timeB - timeA;
        }
        return timeA - timeB;
      });

      if (sorted.length === 0) {
        examsGrid.innerHTML = `
          <div class="empty-state full-grid-span">
            <p>No exams registered yet. Click <strong>+ Add Exam</strong> to start tracking countdowns.</p>
          </div>
        `;
        return;
      }

      examsGrid.innerHTML = sorted
        .map((exam) => {
          const cd = calculateCountdown(exam.date, exam.time);
          const statusClass = cd.expired ? 'past' : cd.days < 3 ? 'urgent' : 'upcoming';
          return `
            <article class="exam-card ${statusClass}" data-id="${escapeHtml(exam.id)}">
              <div>
                <div class="exam-card-header">
                  <h3>${escapeHtml(exam.subject)}</h3>
                  <span class="badge ${cd.expired ? 'badge-completed' : cd.days < 3 ? 'badge-high' : 'badge-low'}">
                    ${cd.expired ? 'Completed / Past' : cd.days < 3 ? 'Urgent (< 3 Days)' : 'Upcoming'}
                  </span>
                </div>
                <p class="exam-meta-line">
                  📅 <strong>${formatReadableDate(exam.date)}</strong> (${escapeHtml(exam.date)}) &bull; 🕒 ${escapeHtml(exam.time)}
                </p>
                <p class="exam-meta-line">
                  📍 Room / Venue: <strong>${escapeHtml(exam.location)}</strong>
                </p>
                ${exam.syllabus ? `<p class="exam-syllabus-line">📖 Topics: ${escapeHtml(exam.syllabus)}</p>` : ''}
              </div>

              <div class="countdown-boxes" data-countdown-target="${escapeHtml(exam.date)}T${escapeHtml(exam.time || '09:00')}:00">
                <div class="countdown-unit">
                  <span class="unit-num cd-days">${String(cd.days).padStart(2, '0')}</span>
                  <span class="unit-label">Days</span>
                </div>
                <div class="countdown-unit">
                  <span class="unit-num cd-hours">${String(cd.hours).padStart(2, '0')}</span>
                  <span class="unit-label">Hours</span>
                </div>
                <div class="countdown-unit">
                  <span class="unit-num cd-mins">${String(cd.minutes).padStart(2, '0')}</span>
                  <span class="unit-label">Mins</span>
                </div>
                <div class="countdown-unit">
                  <span class="unit-num cd-secs">${String(cd.seconds).padStart(2, '0')}</span>
                  <span class="unit-label">Secs</span>
                </div>
              </div>

              <div class="task-actions exam-actions-end">
                <button type="button" class="btn btn-secondary btn-sm" data-action="edit-exam" data-id="${escapeHtml(exam.id)}">✏️ Edit</button>
                <button type="button" class="btn btn-danger btn-sm" data-action="delete-exam" data-id="${escapeHtml(exam.id)}">🗑️ Delete</button>
              </div>
            </article>
          `;
        })
        .join('');
    }

    if (sortSelect) sortSelect.addEventListener('change', renderExams);

    if (openAddExamBtn && examModal) {
      openAddExamBtn.addEventListener('click', () => {
        examForm.reset();
        document.getElementById('exam-edit-id').value = '';
        document.getElementById('exam-date-input').value = getRelativeDateString(7);
        document.getElementById('exam-time-input').value = '09:00';
        modalTitle.textContent = 'Add Upcoming Exam';
        examModal.classList.add('open');
      });
    }

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const modal = document.getElementById(btn.getAttribute('data-close-modal'));
        if (modal) modal.classList.remove('open');
      });
    });

    if (examForm) {
      examForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const editId = document.getElementById('exam-edit-id').value;
        const subject = document.getElementById('exam-subject-input').value.trim();
        const date = document.getElementById('exam-date-input').value;
        const time = document.getElementById('exam-time-input').value || '09:00';
        const location = document.getElementById('exam-location-input').value.trim();
        const syllabus = document.getElementById('exam-syllabus-input').value.trim();

        if (!subject || !date) return;

        if (editId) {
          const existing = exams.find((ex) => ex.id === editId);
          if (existing) {
            existing.subject = subject;
            existing.date = date;
            existing.time = time;
            existing.location = location || 'TBA';
            existing.syllabus = syllabus;
            showToast('Exam details updated!');
          }
        } else {
          exams.push({
            id: generateId('exam'),
            subject,
            date,
            time,
            location: location || 'TBA',
            syllabus
          });
          showToast('New exam added to tracker!');
        }

        saveData(STORAGE_KEYS.EXAMS, exams);
        examModal.classList.remove('open');
        renderExams();
      });
    }

    examsGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const id = btn.getAttribute('data-id');

      if (action === 'delete-exam') {
        exams = exams.filter((ex) => ex.id !== id);
        saveData(STORAGE_KEYS.EXAMS, exams);
        renderExams();
        showToast('Exam deleted.');
      } else if (action === 'edit-exam') {
        const ex = exams.find((item) => item.id === id);
        if (!ex) return;
        document.getElementById('exam-edit-id').value = ex.id;
        document.getElementById('exam-subject-input').value = ex.subject;
        document.getElementById('exam-date-input').value = ex.date;
        document.getElementById('exam-time-input').value = ex.time;
        document.getElementById('exam-location-input').value = ex.location;
        document.getElementById('exam-syllabus-input').value = ex.syllabus || '';
        modalTitle.textContent = 'Edit Exam';
        examModal.classList.add('open');
      }
    });

    renderExams();
    startLiveCountdownTicker();
  }

  /**
   * Updates all `[data-countdown-target]` elements every second without
   * re-rendering the entire DOM tree.
   */
  let countdownIntervalId = null;
  function startLiveCountdownTicker() {
    if (countdownIntervalId) clearInterval(countdownIntervalId);
    countdownIntervalId = setInterval(() => {
      document.querySelectorAll('[data-countdown-target]').forEach((box) => {
        const iso = box.getAttribute('data-countdown-target');
        const parts = iso.split('T');
        const datePart = parts[0];
        const timePart = (parts[1] || '09:00:00').slice(0, 5);
        const cd = calculateCountdown(datePart, timePart);

        const dEl = box.querySelector('.cd-days');
        const hEl = box.querySelector('.cd-hours');
        const mEl = box.querySelector('.cd-mins');
        const sEl = box.querySelector('.cd-secs');

        if (dEl) dEl.textContent = String(cd.days).padStart(2, '0');
        if (hEl) hEl.textContent = String(cd.hours).padStart(2, '0');
        if (mEl) mEl.textContent = String(cd.minutes).padStart(2, '0');
        if (sEl) sEl.textContent = String(cd.seconds).padStart(2, '0');
      });
    }, 1000);
  }

  /* ------------------------------------------------------------------------
     9. Page 5: Focus Timer Logic (timer.html)
     ------------------------------------------------------------------------ */
  function initFocusTimerPage() {
    const timerRoot = document.getElementById('timer-page');
    if (!timerRoot) return;

    const displayEl = document.getElementById('timer-display');
    const statusTextEl = document.getElementById('timer-status-text');
    const ringProgressEl = document.getElementById('timer-ring-progress');
    const startBtn = document.getElementById('btn-timer-start');
    const pauseBtn = document.getElementById('btn-timer-pause');
    const resetBtn = document.getElementById('btn-timer-reset');
    const sessionCountEl = document.getElementById('session-counter-value');
    const totalMinutesEl = document.getElementById('total-focused-minutes');
    const resetSessionsBtn = document.getElementById('btn-reset-sessions');
    const settingsForm = document.getElementById('timer-settings-form');

    const focusInput = document.getElementById('setting-focus-mins');
    const shortBreakInput = document.getElementById('setting-short-break');
    const longBreakInput = document.getElementById('setting-long-break');

    const CIRCUMFERENCE = 691; // 2 * Math.PI * 110

    let currentMode = 'focus'; // 'focus' | 'shortBreak' | 'longBreak'
    let totalSeconds = (timerSettings.focusMinutes || 25) * 60;
    let remainingSeconds = totalSeconds;
    let intervalId = null;
    let isRunning = false;

    // Populate settings inputs
    if (focusInput) focusInput.value = timerSettings.focusMinutes || 25;
    if (shortBreakInput) shortBreakInput.value = timerSettings.shortBreakMinutes || 5;
    if (longBreakInput) longBreakInput.value = timerSettings.longBreakMinutes || 15;

    function playNotificationChime() {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
        osc.frequency.setValueAtTime(880, ctx.currentTime + 0.18); // A5
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.65);
      } catch (e) {
        // Ignore audio errors if blocked by browser autoplay policy
      }
    }

    function getDurationForMode(mode) {
      if (mode === 'shortBreak') return (timerSettings.shortBreakMinutes || 5) * 60;
      if (mode === 'longBreak') return (timerSettings.longBreakMinutes || 15) * 60;
      return (timerSettings.focusMinutes || 25) * 60;
    }

    function updateTimerUI() {
      const mins = Math.floor(remainingSeconds / 60);
      const secs = remainingSeconds % 60;
      const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      if (displayEl) displayEl.textContent = formatted;

      const fraction = totalSeconds > 0 ? (totalSeconds - remainingSeconds) / totalSeconds : 0;
      const offset = CIRCUMFERENCE - fraction * CIRCUMFERENCE;
      if (ringProgressEl) {
        ringProgressEl.style.strokeDashoffset = String(offset);
      }

      if (sessionCountEl) sessionCountEl.textContent = String(timerSettings.completedSessions || 0);
      if (totalMinutesEl) totalMinutesEl.textContent = String(timerSettings.totalFocusedMinutes || 0);
    }

    function switchMode(newMode) {
      pauseTimer();
      currentMode = newMode;
      totalSeconds = getDurationForMode(newMode);
      remainingSeconds = totalSeconds;

      document.querySelectorAll('.mode-pill').forEach((pill) => {
        pill.classList.toggle('active', pill.getAttribute('data-mode') === newMode);
      });

      if (statusTextEl) {
        if (newMode === 'focus') statusTextEl.textContent = 'Ready to Focus';
        else if (newMode === 'shortBreak') statusTextEl.textContent = 'Short Break Recharge';
        else statusTextEl.textContent = 'Long Break Rest';
      }

      updateTimerUI();
    }

    function handleSessionComplete() {
      pauseTimer();
      playNotificationChime();

      if (currentMode === 'focus') {
        timerSettings.completedSessions = (timerSettings.completedSessions || 0) + 1;
        timerSettings.totalFocusedMinutes =
          (timerSettings.totalFocusedMinutes || 0) + (timerSettings.focusMinutes || 25);
        saveData(STORAGE_KEYS.TIMER, timerSettings);
        updateTimerUI();

        const msg = `🎉 Focus session complete! You have completed ${timerSettings.completedSessions} study session(s). Time for a break!`;
        showToast(msg);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Student Hub Focus Timer', { body: msg });
        }
        window.alert(msg);
        switchMode('shortBreak');
      } else {
        const msg = '⏰ Break finished! Ready to start your next focus block?';
        showToast(msg);
        if ('Notification' in window && Notification.permission === 'granted') {
          new Notification('Student Hub Focus Timer', { body: msg });
        }
        window.alert(msg);
        switchMode('focus');
      }
    }

    function startTimer() {
      if (isRunning) return;
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
      isRunning = true;
      if (statusTextEl) {
        statusTextEl.textContent =
          currentMode === 'focus' ? '🔥 Focusing in progress...' : '☕ Enjoying your break...';
      }
      intervalId = setInterval(() => {
        if (remainingSeconds > 0) {
          remainingSeconds -= 1;
          updateTimerUI();
        } else {
          handleSessionComplete();
        }
      }, 1000);
    }

    function pauseTimer() {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
      isRunning = false;
      if (statusTextEl && remainingSeconds < totalSeconds && remainingSeconds > 0) {
        statusTextEl.textContent = '⏸️ Timer Paused';
      }
    }

    function resetTimer() {
      pauseTimer();
      totalSeconds = getDurationForMode(currentMode);
      remainingSeconds = totalSeconds;
      if (statusTextEl) {
        statusTextEl.textContent =
          currentMode === 'focus' ? 'Ready to Focus' : 'Ready for Break';
      }
      updateTimerUI();
    }

    if (startBtn) startBtn.addEventListener('click', startTimer);
    if (pauseBtn) pauseBtn.addEventListener('click', pauseTimer);
    if (resetBtn) resetBtn.addEventListener('click', resetTimer);

    document.querySelectorAll('.mode-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        switchMode(pill.getAttribute('data-mode'));
      });
    });

    if (settingsForm) {
      settingsForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const fMins = Math.max(1, Math.min(180, Number(focusInput.value) || 25));
        const sMins = Math.max(1, Math.min(60, Number(shortBreakInput.value) || 5));
        const lMins = Math.max(1, Math.min(90, Number(longBreakInput.value) || 15));

        timerSettings.focusMinutes = fMins;
        timerSettings.shortBreakMinutes = sMins;
        timerSettings.longBreakMinutes = lMins;
        saveData(STORAGE_KEYS.TIMER, timerSettings);

        resetTimer();
        showToast('Timer settings saved & applied!');
      });
    }

    if (resetSessionsBtn) {
      resetSessionsBtn.addEventListener('click', () => {
        timerSettings.completedSessions = 0;
        timerSettings.totalFocusedMinutes = 0;
        saveData(STORAGE_KEYS.TIMER, timerSettings);
        updateTimerUI();
        showToast('Session counter reset to 0.');
      });
    }

    updateTimerUI();
  }

  /* ------------------------------------------------------------------------
     10. Page 6: Multi-User Login & Registration Logic (login.html)
     ------------------------------------------------------------------------ */
  function initLoginPage() {
    const loginRoot = document.getElementById('login-page');
    if (!loginRoot) return;

    // Explicit Regular Expressions for client-side input validation
    const USERNAME_REGEX = /^[A-Za-z0-9_]{3,}$/;
    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    const tabButtons = document.querySelectorAll('[data-auth-tab]');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const alertBox = document.getElementById('auth-alert');
    const loginSubmitBtn = document.getElementById('btn-login-submit');
    const registerSubmitBtn = document.getElementById('btn-register-submit');

    function showAuthAlert(message, type) {
      if (!alertBox) return;
      alertBox.textContent = message;
      alertBox.className = `auth-alert ${type}`;
    }

    function hideAuthAlert() {
      if (!alertBox) return;
      alertBox.textContent = '';
      alertBox.className = 'auth-alert hidden';
    }

    function switchAuthTab(mode) {
      hideAuthAlert();
      tabButtons.forEach((btn) => {
        const isActive = btn.getAttribute('data-auth-tab') === mode;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-selected', String(isActive));
      });
      if (loginForm) loginForm.classList.toggle('hidden', mode !== 'login');
      if (registerForm) registerForm.classList.toggle('hidden', mode !== 'register');
    }

    // If a valid session already exists, skip login and go straight to Dashboard
    loadStoredAuthSession();
    if (authToken) {
      fetch(`${API_BASE}/api/me`, {
        headers: { Authorization: `Bearer ${authToken}` }
      })
        .then((res) => {
          if (res.ok) {
            window.location.replace('index.html');
          } else {
            clearAuthSession();
          }
        })
        .catch(() => {
          // Backend may not be running yet; keep user on login page
        });
    }

    tabButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        switchAuthTab(btn.getAttribute('data-auth-tab'));
      });
    });

    // Quick-fill buttons for pre-seeded demo student accounts
    document.querySelectorAll('[data-demo-user]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const demoUser = btn.getAttribute('data-demo-user');
        const demoPass = btn.getAttribute('data-demo-pass') || 'password123';
        switchAuthTab('login');
        const userInput = document.getElementById('login-username');
        const passInput = document.getElementById('login-password');
        if (userInput) userInput.value = demoUser;
        if (passInput) passInput.value = demoPass;
        showAuthAlert(
          `Demo credentials for @${demoUser} filled — click "Sign In" to continue!`,
          'success'
        );
      });
    });

    // Sign In Form Handler
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAuthAlert();

        const usernameInput = document.getElementById('login-username');
        const passwordInput = document.getElementById('login-password');
        const username = usernameInput.value.trim();
        const password = passwordInput.value;
        usernameInput.value = username;

        if (!username) {
          showAuthAlert('Please enter your username or email address.', 'error');
          return;
        }

        if (!password) {
          showAuthAlert('Please enter your password.', 'error');
          return;
        }

        if (loginSubmitBtn) loginSubmitBtn.disabled = true;
        try {
          const response = await fetch(`${API_BASE}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
          });
          const data = await response.json();

          if (!response.ok) {
            showAuthAlert(data.detail || 'Login failed. Please check your credentials.', 'error');
            return;
          }

          saveAuthSession(data.token, data.user);
          showAuthAlert(`Welcome back, ${data.user.full_name}! Redirecting...`, 'success');
          window.location.href = 'index.html';
        } catch (err) {
          showAuthAlert(
            'Could not reach the ASP.NET Core server. Make sure "dotnet run" is running on http://127.0.0.1:5000.',
            'error'
          );
        } finally {
          if (loginSubmitBtn) loginSubmitBtn.disabled = false;
        }
      });
    }

    // Create Account (Register) Form Handler
    if (registerForm) {
      registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        hideAuthAlert();

        const fullNameInput = document.getElementById('register-fullname');
        const usernameInput = document.getElementById('register-username');
        const emailInput = document.getElementById('register-email');
        const password = document.getElementById('register-password').value;
        const confirmPassword = document.getElementById('register-confirm-password').value;

        const fullName = fullNameInput.value.trim();
        const username = usernameInput.value.trim();
        const email = emailInput.value.trim();
        fullNameInput.value = fullName;
        usernameInput.value = username;
        emailInput.value = email;

        if (!fullName) {
          showAuthAlert('Please enter your full name.', 'error');
          return;
        }

        if (!USERNAME_REGEX.test(username)) {
          showAuthAlert(
            'Username must be at least 3 characters and contain only letters, numbers, or underscores.',
            'error'
          );
          return;
        }

        if (!EMAIL_REGEX.test(email)) {
          showAuthAlert('Please enter a valid email address (e.g., student@university.edu).', 'error');
          return;
        }

        if (password.length < 6) {
          showAuthAlert('Password must be at least 6 characters long.', 'error');
          return;
        }

        if (password !== confirmPassword) {
          showAuthAlert('Passwords do not match. Please re-enter them.', 'error');
          return;
        }

        if (registerSubmitBtn) registerSubmitBtn.disabled = true;
        try {
          const response = await fetch(`${API_BASE}/api/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              full_name: fullName,
              username,
              email,
              password
            })
          });
          const data = await response.json();

          if (!response.ok) {
            showAuthAlert(data.detail || 'Registration failed. Please check your inputs.', 'error');
            return;
          }

          saveAuthSession(data.token, data.user);
          showAuthAlert(`Account created for ${data.user.full_name}! Redirecting...`, 'success');
          window.location.href = 'index.html';
        } catch (err) {
          showAuthAlert(
            'Could not reach the ASP.NET Core server. Make sure "dotnet run" is running on http://127.0.0.1:5000.',
            'error'
          );
        } finally {
          if (registerSubmitBtn) registerSubmitBtn.disabled = false;
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     11. Application Bootstrap on DOMContentLoaded
     ------------------------------------------------------------------------ */
  document.addEventListener('DOMContentLoaded', async () => {
    initThemeAndNavigation();

    // Login page handles authentication directly
    if (document.getElementById('login-page')) {
      initLoginPage();
      return;
    }

    // Protected pages require an active student session
    loadStoredAuthSession();
    if (!authToken || !currentUser) {
      window.location.replace('login.html');
      return;
    }

    const sessionValid = await verifySessionAndLoadData();
    if (!sessionValid) return;

    initUserNavbar();
    initDashboardPage();
    initAssignmentsPage();
    initTimetablePage();
    initExamsPage();
    initFocusTimerPage();
  });
})();
