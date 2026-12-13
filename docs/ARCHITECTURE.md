# TriageDesk Architecture

## Overview

TriageDesk is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) application with **JWT authentication** and **Role-Based Access Control (RBAC)** for engineering and support teams to log, assign, triage, and resolve bugs or operational incidents.

```text
+-----------------------+   HTTP / JSON + Bearer JWT    +---------------------------+
|   React.js Frontend   | <---------------------------> |  Express.js REST Server   |
|   (Vite, port 5173)   |    Vite proxy in development  |    (Node.js, port 5000)   |
+-----------------------+                               +-------------+-------------+
                                                                      |
                                                             Mongoose ODM
                                                                      |
                                                        +-------------v-------------+
                                                        |         MongoDB           |
                                                        |  (users & issues colls)   |
                                                        +---------------------------+
```

## Role-Based Access Control (RBAC)

| Action | `reporter` | `engineer` | `admin` |
| --- | --- | --- | --- |
| View issues & dashboard stats | Yes | Yes | Yes |
| Report new issue (`open`) | Yes | Yes | Yes |
| Edit title/description/priority/tags | Own `open` issues only | Any issue | Any issue |
| Change status / resolve / close | No (`403`) | Any issue | Any issue |
| Assign engineer (`assigneeId`) | No (`403`) | Yes | Yes |
| Delete issue | Own `open` issues only | No (`403`) | Any issue |
| Add triage note | Yes | Yes | Yes |
| Delete triage note | Own notes only | Own notes only | Any note |

## Backend Structure (`server/`)

- `src/server.js`: Loads environment variables, connects to MongoDB, and starts the HTTP server with graceful shutdown handling.
- `src/app.js`: Configures Express middleware (`cors`, `express.json`), `/api/health`, `/api/auth`, `/api/issues`, 404 handler, and centralized error middleware.
- `src/config/db.js`: Mongoose connection and disconnection helpers.
- `src/models/User.js`: Mongoose `User` schema (`name`, `email`, `passwordHash`, `role`).
- `src/models/Issue.js`: Mongoose `Issue` schema with `reporterId` / `assigneeId` references, embedded triage comment subdocuments (`authorId`, `author`, `authorRole`, `message`), shared enum constants, and query indexes.
- `src/middleware/`: `requireAuth` & `requireRole` JWT guards (`authMiddleware.js`), `asyncHandler.js`, and centralized `errorHandler.js`.
- `src/validators/`: Input validation and sanitization for auth (`authValidator.js`) and issues (`issueValidator.js`).
- `src/controllers/`: Auth handlers (`authController.js`) and issue CRUD + RBAC + `$facet` stats (`issueController.js`).

## API Endpoints

### Auth (`/api/auth`)

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Register a new account and return JWT + user |
| `POST` | `/api/auth/login` | Public | Authenticate credentials and return JWT + user |
| `GET` | `/api/auth/me` | Bearer JWT | Return current authenticated user profile |
| `GET` | `/api/auth/assignable` | `engineer` / `admin` | List engineers and admins available for assignment |

### Health & Issues (`/api/health`, `/api/issues`)

| Method | Endpoint | Auth | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Service and MongoDB readiness check |
| `GET` | `/api/issues/stats` | Bearer JWT | Aggregated counts by status, priority, and open critical count |
| `GET` | `/api/issues` | Bearer JWT | Paginated, filtered, scoped, and sorted list of issues |
| `GET` | `/api/issues/:id` | Bearer JWT | Single issue detail with triage comments |
| `POST` | `/api/issues` | Bearer JWT | Create a new issue (reporter derived from JWT user) |
| `PATCH` | `/api/issues/:id` | Bearer JWT + RBAC | Update issue fields, assign owner, or transition status |
| `DELETE` | `/api/issues/:id` | Bearer JWT + RBAC | Delete an issue (Admin, or Reporter on own `open` issue) |
| `POST` | `/api/issues/:id/comments` | Bearer JWT | Append a triage note attributed to the signed-in user |
| `DELETE` | `/api/issues/:id/comments/:commentId` | Bearer JWT + RBAC | Remove a triage note (author or Admin) |
