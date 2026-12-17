# Task Management App

**Plan clearly. Focus deeply. Finish consistently.**

**Live demo:** https://task-management-app-uxv2.onrender.com · **Repository:** https://github.com/brainrotmilindexe/task-management-app

A complete, local-first personal productivity workspace built with React, TypeScript, Vite, Tailwind CSS and IndexedDB. It brings tasks, projects, calendar planning, time-blocking, a focus timer, notes, analytics and eight complete themes into one polished interface.

- Deployable as a static site on Render's free tier: no backend, no API keys, no paid services.
- Every feature is free. There are no premium tiers, locked themes, subscriptions or upgrade prompts.
- Data stays on the device in IndexedDB. No accounts, no tracking, no cloud sync claims.

---

## Table of contents

1. [Project title](#task-management-app)
2. [Project overview](#project-overview)
3. [Problem statement](#problem-statement)
4. [Why this application exists](#why-this-application-exists)
5. [Why reminders, calendars or generic AI tools are not complete substitutes](#why-reminders-calendars-or-generic-ai-tools-are-not-complete-substitutes)
6. [Main features](#main-features)
7. [Theme gallery](#theme-gallery)
8. [Technology stack](#technology-stack)
9. [Application architecture](#application-architecture)
10. [Screenshots](#screenshots)
11. [Installation instructions](#installation-instructions)
12. [Local development instructions](#local-development-instructions)
13. [Render deployment instructions](#render-deployment-instructions)
14. [Data storage and privacy](#data-storage-and-privacy)
15. [Keyboard shortcuts](#keyboard-shortcuts)
16. [Known limitations](#known-limitations)
17. [Future improvements](#future-improvements)
18. [About this project](#about-this-project)
19. [License](#license)

---

## Project overview

**Task Management App** is a personal task management and productivity application for students, professionals, developers and anyone who juggles several responsibilities at once. It helps you:

- Capture and organise tasks with priorities, due dates, times, tags, subtasks and recurrence.
- Group work into projects and track progress automatically.
- Plan days and weeks with a planner, calendar and time-blocks.
- Protect focused work with a built-in focus timer and session history.
- Keep notes linked to projects.
- Understand real productivity with charts built only from your stored activity.
- Personalise the workspace with eight full themes, a System Default option and accent colours.
- Own your data with JSON/CSV export, validated JSON import and a clear-data option.

The design goal is simple: **turn overwhelming workloads into organised, manageable tasks and measurable progress.**

---

## Problem statement

Students and early-career professionals often track work across a mix of notebooks, chat messages, spreadsheets, calendar events and several apps. The result is duplicated effort, missed deadlines, unclear priorities and no reliable picture of progress over time. Generic to-do lists are too thin for project work, and heavier tools are often subscription-based, account-bound or cluttered with features that are not needed for personal use.

This project addresses that gap with one focused, free, local-first application that a single person can use every day.

---

## Why this application exists

The purpose of **Task Management App** is to provide a unified, customisable, local-first productivity environment that combines:

- Task organisation.
- Project tracking.
- Daily and weekly planning.
- Focus management.
- Notes.
- Personal productivity analytics.

All of these live in one interface, with persistent structured task data and direct workflow controls. The application is designed for a focused personal workflow, and it does **not** claim to replace every productivity tool.

---

## Why reminders, calendars or generic AI tools are not complete substitutes

- **Calendar tools** mainly focus on scheduling. They show when something happens, but they are not built to break work into tasks, subtasks and project milestones, or to track completion and focus time over weeks.
- **Ordinary reminders** are simple alerts. They do not model projects, priorities, recurring work, notes, planning views or progress.
- **Generic AI assistants** mainly provide conversational help. They can suggest plans, but they do not keep persistent structured task data, provide direct workflow controls, visual organisation or continuous progress tracking in one place without accounts or keys.
- This application combines those missing pieces locally: structured tasks, project progress, calendar and planner views, a focus timer, notes and real analytics. It is a dedicated workflow tool, not a chatbot and not just another reminder.

---

## Main features

### Application shell

- Collapsible sidebar with task views and workspace sections.
- Top bar with search trigger, quick-add task button, theme menu, notification center and preferences/data menu.
- Mobile bottom navigation and a slide-in navigation drawer.
- Command palette (`Ctrl + K` / `⌘ + K`) for searching tasks, projects, notes and tags, and for running commands.
- Offline indicator in the top bar when the browser goes offline.

### Dashboard

- Time-aware greeting: *"Good day! Let's make today productive."* with the dynamic current date and a contextual message.
- Four live statistics cards: Total, Completed, Pending and Overdue tasks.
- Today's progress with completed count, total, percentage and an animated progress bar.
- Today's task list with inline complete, edit and delete actions.
- Upcoming deadlines in chronological order, with overdue tasks shown calmly.
- Project overview with colours, completion percentages and task counts.
- Seven-day productivity bar chart from real completion history, with tooltips.
- Quick actions: Add Task, Create Project, Open Calendar, Start Focus Session.

### My Tasks

- Views: All Tasks, Today, Upcoming, Overdue, Completed and Important.
- Full task model: ID, title, description, priority, status, due date, due time, creation date, completion date, project, tags, subtasks, recurrence, estimate, notes and ordering.
- Priorities: Urgent, High, Medium, Low. Statuses: Not Started, In Progress, Completed.
- Create, edit, delete, duplicate, complete, reopen, bulk complete, bulk delete.
- Drag-and-drop reordering in list view (switches to Manual order).
- Search, sorting (due date, priority, manual, newest, title) and filtering (priority, project, tag, text).
- List view and card view.
- In-place editing through a polished modal with validation, subtask checklists and tag parsing.
- Undo toasts for completion and deletion.

### Projects

- Unlimited projects with name, description, colour, creation date, target date and status.
- Project cards with automatic progress and overdue badges, plus a separate archived section.
- Project detail page with total, completed, pending, overdue, completion percentage and a project-specific task list.
- Create, edit, archive/restore and delete. Deleting a project keeps its tasks and notes (they become unassigned), and the action can be undone.

### Calendar

- Month, week and day views with previous/next navigation and a Today shortcut.
- Tasks appear on their due dates with priority colour indicators and titles.
- Desktop month view: select a date number (or an empty day cell) to create a task for that date; click a task chip to edit it.
- Mobile month view: compact priority dots and task counts; tap a date to open its day view.
- Week view stacks into readable day columns on mobile.
- Local date keys are used throughout, so month boundaries, leap years and time zones do not shift tasks.

### Planner

- Week strip with open task counts per day and prev/next week navigation.
- Daily agenda with an hourly time-block timeline (07:00–21:00), plus Anytime, earlier and later groups.
- Set or change a task's time with a time input on every row, or drag a task onto an hour slot (desktop).
- Unscheduled tasks inbox with "Add to day".
- Daily priorities: the top three open tasks for the selected day.
- Clear Planned, In progress and Completed labels.

### Focus Mode

- Focus (default 25 min), short break (5 min), long break (15 min) and custom duration (1–180 min).
- Start, pause, resume and reset with timestamp-based countdown for accuracy in background tabs.
- Countdown ring, live status and selected task association.
- Session completion tracking with a session history list.
- Optional ambient glow visual effect (no external audio or services).
- Completed focus and custom sessions feed analytics; breaks appear in history only.
- Browser notification when a session finishes (if notifications are enabled and permitted).

### Analytics

- Date ranges: 7, 30 or 90 days.
- KPIs: tasks completed in period, completion rate for tasks due in period, overdue count, focus time.
- Daily completed tasks bar chart.
- Weekly productivity chart (Monday-based weeks).
- Productivity trend chart with daily completions and a seven-day rolling average.
- Priority distribution donut with legend.
- Project progress bars.
- Overdue statistics by priority.
- Current and longest productivity streaks.
- Every number and chart is calculated from stored data. Empty states explain what to do when there is not enough data yet.

### Notes

- Create, edit, delete, search, pin and assign notes to projects.
- Creation and last-edited timestamps, word count and clear auto-save to local storage.
- Undo after deleting a note.
- Responsive two-pane layout on desktop and list/editor panes on mobile.

### Settings

- Appearance: theme previews, accent colour selection, default priority and default calendar view.
- Notifications: browser notification master switch, due-date reminders, overdue alerts and focus-session alerts; permission status and a test notification; permission is only requested after a click.
- Focus timer: default durations and ambient glow.
- Data management: JSON export, validated JSON import, CSV export, sample workspace, remove sample data, clear all data with confirmation.
- Keyboard shortcuts reference.
- About This Project section.

### Advanced productivity features

- Automatic overdue detection and Today/Upcoming/Overdue grouping.
- Priority-based sorting and automatic project progress.
- Recurring tasks: completing a daily, weekly or monthly task schedules the next occurrence.
- Productivity streaks from real completion history.
- Undo for task completion, task deletion, bulk actions, note deletion and project deletion.
- Attractive empty states with useful actions on every main page.
- Optional sample workspace, clearly flagged as sample data and easy to remove without touching your own records.

### Progressive Web App and offline support

- Web app manifest with 192 px, 512 px, maskable and SVG icons.
- Service worker (production build) that caches the app shell and static assets and serves deep links offline.
- Offline status indicator in the top bar.
- IndexedDB data stays available offline. Browser notification permission is optional and never requested on load.

---

## Theme gallery

Nine appearance options are available: **System Default** (follows the operating system) plus eight complete themes. A separate accent colour picker overrides the primary colour.

| Theme | Character | Background | Surface | Primary |
| --- | --- | --- | --- | --- |
| Light | Clean, bright, professional | `#F6F7FB` | `#FFFFFF` | `#635BEB` |
| Dark | Comfortable, sophisticated dark interface | `#11131B` | `#191C27` | `#938BFF` |
| Midnight | Deep navy with violet accents | `#0A0F1E` | `#111A33` | `#8B7CFF` |
| Ocean | Blue and cyan, calm and clear | `#F1F7FB` | `#FFFFFF` | `#0B6FA8` |
| Forest | Green and natural tones | `#F2F6F1` | `#FFFFFF` | `#2C7A4B` |
| Sunset | Warm orange and coral shades | `#FCF4EF` | `#FFFFFF` | `#C24E28` |
| Rose | Muted pink with sophisticated purple | `#FAF3F6` | `#FFFFFF` | `#B04480` |
| High Contrast | Maximum legibility for accessibility | `#FFFFFF` | `#F4F4F4` | `#1B3DB8` |

Every theme styles the sidebar, navigation, cards, buttons, forms, modals, dropdowns, charts, calendar, tooltips, focus mode and scrollbars through central CSS variables in `src/index.css`. Theme choices are saved to IndexedDB and restored on reload. Theme changes use a brief colour transition and respect reduced-motion preferences.

| Light dashboard | Dark dashboard |
| --- | --- |
| ![Dashboard in the Light theme](docs/screenshots/dashboard-light.png) | ![Dashboard in the Dark theme](docs/screenshots/dashboard-dark.png) |

| Theme picker |
| --- |
| ![Theme previews in Settings](docs/screenshots/settings-themes.png) |

---

## Technology stack

| Area | Choice |
| --- | --- |
| UI library | React 18 |
| Language | TypeScript (strict) |
| Build tool | Vite 5 |
| Styling | Tailwind CSS 3 with CSS custom properties for design tokens |
| Icons | Lucide React (outline icons) |
| Charts | Recharts |
| Routing | React Router 6 |
| Persistence | IndexedDB (native API, no wrapper dependency) |
| Fonts | Inter (interface) and Manrope (display), from Google Fonts |
| PWA | Web app manifest, generated PNG icons, hand-written service worker |
| Hosting target | Render Static Site (free tier) |

No backend, database server, API key, analytics script or tracking service is used.

---

## Application architecture

### Folder structure

```text
task-management-app/
├── docs/
│   └── screenshots/              # README screenshots
├── public/
│   ├── icons/                    # SVG and PNG app icons
│   ├── manifest.webmanifest      # PWA manifest
│   └── sw.js                     # Service worker (app-shell cache)
├── src/
│   ├── components/
│   │   ├── CommandPalette.tsx    # Ctrl/⌘+K search and commands
│   │   ├── Feedback.tsx          # Toast host and confirm dialog host
│   │   ├── Layout.tsx            # Sidebar, top bar, notifications, mobile nav, shell
│   │   ├── ProjectModal.tsx      # Create / edit project form
│   │   ├── TaskItem.tsx          # Reusable task row
│   │   ├── TaskModal.tsx         # Create / edit task form with validation
│   │   └── ui.tsx                # Button, Badge, Modal, Toggle, EmptyState, etc.
│   ├── db/
│   │   └── indexeddb.ts          # IndexedDB open/load/save/wipe helpers
│   ├── lib/
│   │   ├── dates.ts              # Local date keys, calendar grids, formatting
│   │   ├── importExport.ts       # Export bundle, CSV, validation and merge
│   │   ├── notify.ts             # Optional browser notification helpers
│   │   ├── sample.ts             # Sample workspace generator (flagged items)
│   │   └── utils.ts              # Sorting, streaks, progress, CSV escaping, etc.
│   ├── pages/
│   │   ├── Analytics.tsx
│   │   ├── Calendar.tsx
│   │   ├── Dashboard.tsx
│   │   ├── Focus.tsx
│   │   ├── Notes.tsx
│   │   ├── Planner.tsx
│   │   ├── Projects.tsx
│   │   ├── Settings.tsx
│   │   └── Tasks.tsx
│   ├── store/
│   │   ├── AppContext.tsx        # Central state, actions, undo toasts, modals
│   │   └── defaults.ts           # App constants and default preferences
│   ├── themes.ts                 # Theme metadata, previews, accents, applyTheme
│   ├── types.ts                  # Shared TypeScript models and constants
│   ├── App.tsx                   # Routing, lazy pages, theme sync, error boundary
│   ├── index.css                 # Design tokens, themes, base styles, animations
│   └── main.tsx                  # React entry point and service worker registration
├── .gitignore
├── index.html
├── LICENSE
├── package.json
├── postcss.config.js
├── render.yaml                   # Render Blueprint for the static site
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

### Data flow

1. `AppProvider` loads all records from IndexedDB on startup and shows a splash skeleton while loading.
2. Pages read tasks, projects, notes, sessions and preferences from the central context.
3. Actions update state synchronously and schedule a debounced write (150 ms) to IndexedDB; a best-effort flush also runs when the page is hidden or closed.
4. Derived views (today, upcoming, overdue, project progress, streaks, charts) are computed from stored data with `useMemo`, so nothing is fabricated.
5. Theme and accent are applied to the document root by `ThemeSync` whenever preferences or the system colour scheme change.

### IndexedDB schema

Database name: `task-management-app` (version 1).

| Object store | Key | Contents |
| --- | --- | --- |
| `tasks` | `id` | Full task records including subtasks, tags and recurrence |
| `projects` | `id` | Project records and status |
| `notes` | `id` | Note body, pin state, project link and timestamps |
| `sessions` | `id` | Completed focus and break sessions |
| `prefs` | `key` (`app`) | Theme, accent, defaults, notification settings, focus settings, sidebar state |

### Design system

- Centralised tokens in `src/index.css` and mapped into Tailwind colours in `tailwind.config.js`.
- No hard-coded component colours; components use `bg-surface`, `text-ink`, `border-line`, `text-primary`, etc.
- Type scale: Inter for interface text, Manrope for headings and display numbers.
- Reusable UI kit: buttons with variants and sizes, badges, toggles, segmented controls, modals with focus trapping and focus return, empty states, progress bars and toast notifications.
- Responsive breakpoints tested at 360, 390, 768, 1024, 1440 and 1920 px.
- Reduced-motion media query disables non-essential animations.

### Accessibility

- Semantic landmarks (`header`, `nav`, `main`, `aside`, `section`) and one `h1` per page.
- Skip link to main content.
- Visible focus indicators and keyboard-operable menus, modals and palette.
- ARIA labels on icon buttons, checkboxes and inputs; `aria-current`, `aria-pressed`, `aria-checked`, `aria-selected`, `aria-live` and `role="progressbar"` where appropriate.
- Status is never shown by colour alone (text labels accompany priority, overdue and progress indicators).
- Modals trap focus, close with `Escape` and return focus to the trigger.
- Toasts use a polite live region; confirmation dialogs use `role="alertdialog"`.

---

## Screenshots

All screenshots were captured from the production build with the optional sample workspace loaded (sample items are flagged and removable from Settings → Data management).

| My Tasks (list) | My Tasks (cards) |
| --- | --- |
| ![My Tasks list view](docs/screenshots/tasks-light.png) | ![My Tasks card view](docs/screenshots/tasks-cards.png) |

| Projects | Project progress |
| --- | --- |
| ![Projects overview](docs/screenshots/projects-light.png) | Open any project to see total, completed, pending and overdue tasks with a progress bar. |

| Calendar (Light) | Calendar (Dark) |
| --- | --- |
| ![Calendar month view](docs/screenshots/calendar-light.png) | ![Calendar in dark theme](docs/screenshots/calendar-dark.png) |

| Planner | Focus Mode |
| --- | --- |
| ![Weekly planner with time blocks](docs/screenshots/planner-light.png) | ![Focus timer](docs/screenshots/focus-light.png) |

| Analytics (Light) | Analytics (Dark) |
| --- | --- |
| ![Analytics charts](docs/screenshots/analytics-light.png) | ![Analytics in dark theme](docs/screenshots/analytics-dark.png) |

| Notes |
| --- |
| ![Notes workspace](docs/screenshots/notes-light.png) |

| Mobile dashboard | Mobile calendar | Mobile tasks |
| --- | --- | --- |
| ![Mobile dashboard](docs/screenshots/mobile-dashboard.png) | ![Mobile calendar](docs/screenshots/mobile-calendar.png) | ![Mobile tasks](docs/screenshots/mobile-tasks.png) |

| Mobile navigation drawer |
| --- |
| ![Mobile navigation](docs/screenshots/mobile-menu.png) |

---

## Installation instructions

Requirements:

- Node.js 18 or newer (Node 20+ recommended).
- npm 9 or newer.
- A modern browser with IndexedDB support (Chrome, Edge, Firefox, Safari).

```bash
# 1. Get the project
git clone https://github.com/brainrotmilindexe/task-management-app.git
cd task-management-app

# 2. Install dependencies from the lockfile
npm install

# 3. Start the development server
npm run dev
```

Open the address printed by Vite (default `http://localhost:3000`).

To try the production build locally:

```bash
npm run build
npm run preview
```

---

## Local development instructions

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start Vite with hot module replacement on port 3000 |
| `npm run build` | Type-check with `tsc --noEmit` and create the production bundle in `dist/` |
| `npm run preview` | Serve the production build locally (port 4173) |
| `npm run typecheck` | Run the TypeScript check without emitting files |

### Where to change things

- **Design tokens and themes:** `src/index.css` (theme variables) and `src/themes.ts` (theme previews, accent list, `applyTheme`).
- **State and actions:** `src/store/AppContext.tsx`.
- **Storage:** `src/db/indexeddb.ts`.
- **Sample workspace:** `src/lib/sample.ts`.
- **New pages:** add a lazy route in `src/App.tsx` and a link in `src/components/Layout.tsx`.
- **Task form fields:** `src/components/TaskModal.tsx` and `src/types.ts`.

The service worker only registers in production builds, so development keeps instant hot reloading.

---

## Render deployment instructions

The app is a static single-page application. It needs **no backend, no database service and no paid Render plan**.

### Live deployment

This project is already deployed on Render's free static hosting:

- **Live app:** https://task-management-app-uxv2.onrender.com
- **GitHub repository:** https://github.com/brainrotmilindexe/task-management-app
- **Render dashboard:** https://dashboard.render.com/static/srv-dci3eki9lscs73f0pbmg
- **Service:** Render Static Site `task-management-app` (build `npm run build`, publish `dist`, rewrite `/*` → `/index.html`, auto-deploys on every push to `main`)

The live site is a fresh, empty workspace for each visitor because all data is stored in the visitor's own browser. Use **Load sample workspace** on the dashboard to explore it with example data.

### Option A — Blueprint (recommended)

The repository includes `render.yaml`:

```yaml
services:
  - type: web
    name: task-management-app
    runtime: static
    buildCommand: npm run build
    staticPublishPath: ./dist
    pullRequestPreviewsEnabled: false
    routes:
      - type: rewrite
        source: /*
        destination: /index.html
    headers:
      - path: /*
        name: X-Content-Type-Options
        value: nosniff
      - path: /*
        name: Referrer-Policy
        value: strict-origin-when-cross-origin
      - path: /assets/*
        name: Cache-Control
        value: public, max-age=31536000, immutable
      - path: /sw.js
        name: Cache-Control
        value: no-cache
```

Steps:

1. Push this repository to GitHub.
2. In the Render dashboard choose **New → Blueprint**.
3. Select the `task-management-app` repository.
4. Render reads `render.yaml` and creates a **Static Site**.
5. Click **Apply**. The build runs `npm run build` and publishes `./dist` over HTTPS.

### Option B — Manual static site

1. Push the repository to GitHub.
2. In Render choose **New → Static Site** and connect the repository.
3. Settings:
   - **Build Command:** `npm run build`
   - **Publish Directory:** `dist`
4. Add a **Rewrite** rule:
   - Source: `/*`
   - Destination: `/index.html`
   This makes client-side routes such as `/tasks/today` and `/calendar` work on refresh and direct links.
5. Choose the **Free** instance type and deploy.

### Notes for Render

- `vite.config.ts` uses base `/` and relative asset URLs generated by Vite, which work on Render's HTTPS domain.
- The PWA manifest, service worker and icons are served from `public/` and copied to `dist/` by Vite. `render.yaml` also sets long-lived caching for `/assets/*` and `no-cache` for `/sw.js`.
- HTTPS is provided automatically and is required for the service worker and notifications. The app still runs on plain HTTP but without those two browser features.
- Because the data lives in each visitor's browser (IndexedDB), every deployment is a fresh personal workspace per browser. There is no shared server database to configure.

Verify after deploy: open the root page, switch theme, add a task, refresh (data should persist), open a deep link such as `/analytics` directly, and check DevTools → Application → Manifest/Service Workers.

---

## Data storage and privacy

- **Single-user, device-local architecture.** There are no accounts, sign-in screens, servers, analytics or tracking scripts.
- Tasks, projects, notes, focus sessions and preferences are stored in **IndexedDB** in the browser on this device. Data survives refreshes and browser restarts.
- **No cloud synchronisation exists.** Data does not move between browsers or devices by itself. Use **Export all data (JSON)** and **Import JSON backup** to move or restore a workspace.
- **Clearing site data** in browser settings removes everything stored by the app. Keep JSON backups if the data matters.
- **Import** is validated before anything changes (`src/lib/importExport.ts`). Invalid files are rejected with a readable message. Valid records are merged without overwriting existing data; colliding IDs are given new IDs and project references are remapped.
- **CSV export** includes all task fields and is intended for spreadsheets and reporting.
- **Clear all data** asks for confirmation and lists exactly what will be removed. Theme and preferences are kept.
- **Sample workspace** items are flagged with `sample: true`. "Remove sample data" deletes only flagged items.
- **Service worker cache** stores only the application shell and static assets, never personal task data. Personal data remains in IndexedDB.
- **Browser notifications** are optional and only requested when you click an enable button. They are sent by the open page, not by a server.

---

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl + K` / `⌘ + K` | Open search and the command palette |
| `N` | Create a new task (outside text fields) |
| `Esc` | Close dialogs, menus and the command palette |
| `↑` / `↓` | Move through command palette results |
| `Enter` | Run the selected command palette result |
| `Enter` (in subtask field) | Add a subtask in the task form |
| `Tab` / `Shift + Tab` | Move between controls |

---

## Known limitations

- **Local to one browser on one device.** There is no login, cloud backup or multi-user collaboration. Moving data requires JSON export/import.
- **Browser notifications require the app to be open** in a tab or installed window. A closed app cannot send reminders because there is no server.
- **Notification support depends on the browser and operating system.** Some browsers block or hide notifications in private windows or when Do Not Disturb is on. The app explains permission state in Settings and always provides in-app notifications.
- **PWA install prompts vary by browser.** On iOS, use Share → Add to Home Screen. On desktop Chrome/Edge, use the install icon in the address bar.
- **Offline mode is provided by a service worker in production builds.** In development mode the service worker is not registered.
- **Google Fonts are loaded from the network.** When offline, the interface falls back to system fonts.
- **Undo applies to** task completion, task deletion, bulk completion/deletion, note deletion and project deletion. Other edits (for example, editing task text) are saved immediately.
- **Drag-and-drop** reordering and planner time-block dragging rely on HTML5 drag events, which are limited on touch devices. Touch users can use the sort controls and the time inputs instead.
- **Sample analytics are only sample data.** After loading the sample workspace, charts reflect its flagged history until you remove it.
- **No file attachments or rich-text formatting in notes.** Notes are plain text with a clean writing area.

---

## Future improvements

- Optional encrypted JSON backup with a passphrase.
- Calendar integration through `.ics` export/import.
- Subtask templates and richer recurring rules (for example weekdays only).
- Board view with custom status columns.
- Time tracking per task in addition to the focus timer.
- Multi-device sync using an optional self-hosted backend, clearly opt-in and documented.
- Additional high-contrast and colour-blind friendly palettes.
- Automated end-to-end tests with Playwright and unit tests for date and import logic.

---

## About this project

- **Project:** Task Management App.
- **Academic context:** B.Tech Mechanical Engineering portfolio project.
- **Purpose:** Demonstrate practical software engineering skills through the development of a comprehensive productivity application.
- **Tagline:** Plan clearly. Focus deeply. Finish consistently.
- **Version:** 1.0.0.
- **Skills demonstrated:** Frontend development, React and TypeScript, UI/UX design, responsive web development, state management, persistent data storage, data visualisation, accessibility, application architecture and deployment.
- **Architecture transparency:** Single-user, device-local application with IndexedDB storage and no paid infrastructure, API keys or subscriptions. Every feature is free.

The same information is available inside the app on **Settings → About This Project**.

---

## License

This project is released under the **MIT License**. See [LICENSE](LICENSE) for the full text.

You are free to use, study, modify and share it. Attribution is appreciated.
