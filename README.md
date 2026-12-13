# TriageDesk — Role-Based Issue & Incident Triage Tracker (MERN)

**TriageDesk** is a full-stack issue and incident triage web application built with **MongoDB, Express.js, React.js, and Node.js (MERN)**. It includes **JWT authentication** and **Role-Based Access Control (RBAC)** so reporters, engineers, and admins each have realistic responsibilities across the bug lifecycle (`open` → `in_progress` → `resolved` → `closed`).

---

## Problem Statement

Early-stage teams and support groups often track bugs in scattered chat threads or allow everyone unrestricted edit/delete access in shared spreadsheets. TriageDesk separates responsibilities across **Reporters**, **Engineers**, and **Admins** while providing a live triage queue, aggregated metrics, and embedded investigation notes.

---

## Features & Functionality

- **JWT Authentication & Role-Based Access Control**:
  - Register or sign in (`bcryptjs` password hashing + `jsonwebtoken` Bearer auth).
  - **Reporter**: reports new issues, views queue, adds triage notes, and can edit/delete only their own `open` issues.
  - **Engineer**: assigns issues to team members, changes priority/status, resolves/closes issues, and posts triage notes (cannot delete issues).
  - **Admin**: full triage permissions plus ability to delete any issue or triage note.
  - **Quick Demo Accounts** on the sign-in screen (after running `npm run seed`) to switch between Reporter, Engineer, and Admin in one click.
- **Live Summary Dashboard**: MongoDB `$facet` aggregation pipeline computes total issues, counts by status, counts by priority, and open critical alerts. Clicking KPI cards applies quick filters.
- **Search, Filter, Scope, Sort & Pagination**:
  - Filter by ownership (`All Issues`, `Reported by Me`, `Assigned to Me`), status, priority, category, and debounced keyword search.
  - Sort by newest, oldest, recently updated, or title with server-side pagination.
- **Triage Notes Thread**:
  - Embedded MongoDB subdocuments attributed to the signed-in user (`authorId`, `author`, `authorRole`) with owner/admin deletion rules.
- **Health Check & Error Handling**:
  - `GET /api/health` reports API and MongoDB readiness in the header.
  - Centralized Express error middleware handles `401`/`403` auth errors, invalid `ObjectId`s, duplicate email `409`s, validation errors, malformed JSON, and `404`s.

---

## Technologies Used

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite 5, Fetch API, Custom CSS Design System |
| **Backend** | Node.js, Express.js 4, `bcryptjs`, `jsonwebtoken`, CORS, dotenv |
| **Database** | MongoDB, Mongoose 8 (Schemas, References, Indexes, Aggregation `$facet`, Subdocuments) |
| **Testing** | Node.js built-in test runner (`node:test`, `node:assert/strict`) |

---

## Application Architecture

```text
d:\frigga\
├── docs/
│   └── ARCHITECTURE.md          # Detailed system diagram, RBAC matrix, schema & API contract
├── server/
│   ├── scripts/seed.js          # Demo users (reporter/engineer/admin) + 6 sample issues
│   ├── src/
│   │   ├── config/db.js         # Mongoose connect / disconnect helpers
│   │   ├── controllers/         # Auth & Issue request handlers + MongoDB aggregation
│   │   ├── middleware/          # requireAuth/requireRole, asyncHandler, errorHandler
│   │   ├── models/              # User & Issue/Comment Mongoose schemas + indexes
│   │   ├── routes/              # /api/auth and /api/issues Express routers
│   │   ├── validators/          # Auth & Issue validation helpers + ApiError
│   │   ├── app.js               # Express app factory
│   │   └── server.js            # HTTP server bootstrap & graceful shutdown
│   └── tests/                   # Unit & RBAC REST API integration tests
└── client/
    ├── vite.config.js           # Vite dev server + /api proxy to Express
    └── src/
        ├── api/issueApi.js      # Auth-aware Fetch client + token storage + ApiClientError
        ├── components/          # AuthScreen, Header, StatsBar, FilterBar, IssueList, Modals
        ├── utils/formatters.js  # Labels, RBAC UI guards & date formatting helpers
        ├── App.jsx              # Session & dashboard state orchestration
        └── index.css            # Responsive UI styling
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full RBAC matrix, schema, and API reference.

---

## Setup & Installation

### Prerequisites

- **Node.js** v18+ (v20 LTS recommended)
- **npm** v9+
- **MongoDB** (local Community Server on `mongodb://127.0.0.1:27017` or a MongoDB Atlas URI)

### 1. Install Dependencies

From the project root:

```powershell
npm run install:all
```

### 2. Configure Environment Variables

Copy `server/.env.example` to `server/.env`:

```powershell
Copy-Item server\.env.example server\.env
```

Default values in `server/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/triagedesk
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=triagedesk-dev-secret-change-me
JWT_EXPIRES_IN=7d
NODE_ENV=development
```

---

## Running the Application

### 1. Seed Demo Users & Sample Issues

With MongoDB running, populate 3 demo user accounts (`Demo@1234`) and 6 linked issues:

```powershell
npm run seed
```

Demo accounts created by `npm run seed`:
- `maya@triagedesk.dev` (`reporter`)
- `devon@triagedesk.dev` (`engineer`)
- `priya@triagedesk.dev` (`admin`)

### 2. Start the Backend API

```powershell
npm run dev:server
```

The Express API runs at `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

### 3. Start the React Frontend

In a second terminal:

```powershell
npm run dev:client
```

Open `http://localhost:5173` in your browser and sign in using the **Quick Demo Accounts** or register a new account.

### 4. Run Backend Tests

```powershell
npm run test:server
```

---

## Screenshots & Demonstration

> **[TODO before submission]**: Add screenshots or a short screen-recording GIF/link demonstrating:
> 1. Sign-in screen with Quick Demo Accounts / registration
> 2. Reporter view vs. Engineer/Admin view showing role-based controls
> 3. Issue detail modal with status transition and triage notes

---

## Known Limitations

- **Self-selected role during registration**: For easy testing and evaluation, `POST /api/auth/register` allows choosing `reporter`, `engineer`, or `admin`. In a production deployment, `engineer` and `admin` role elevation would be restricted to an admin user-management panel.
- **Regex-based keyword search**: Search uses escaped case-insensitive regular expressions across `title`, `description`, `reporter`, `assignee`, and `tags`. For very large collections, MongoDB Atlas Search or dedicated `$text` indexes is recommended.
- **Backend API tests stub Mongoose model calls**: `server/tests/issueApi.test.js` stubs Mongoose model methods so tests run quickly without a live MongoDB daemon; end-to-end persistence should also be verified against a running MongoDB instance (`npm run seed` + live workflows).

---

## AI Development Experience (Code0 VS Code Extension)

I used the [Code0 VS Code Extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0) during development to review the frontend, verify the backend, explore the repository, and shape the UI.

| Activity | How I used Code0 | Result |
| --- | --- | --- |
| **Frontend review** | Asked Code0 to look for bugs in the frontend design. | Used its feedback to review and improve the frontend. |
| **Backend verification** | Used Code0 to run the backend tests. | The tests completed successfully. |
| **UI design exploration** | Reviewed Code0's frontend design suggestions and implemented the ones that fit the application. | The implemented suggestions helped refine the interface. |
| **Codebase navigation** | Used the graph view to explore how parts of the repository relate to each other, and tried Code0's different modes while working. | The graph made it easier to navigate the codebase, and the different modes helped me clarify what I wanted to do in the repository. |
