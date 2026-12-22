# InternTrack

A full-stack **MERN** application that helps students and early-career developers keep every internship or job application organised in one place instead of a spreadsheet.

You can create an account, log every application (company, role, status, dates, notes, links), move it through a hiring pipeline, and see a live summary of where your search stands.

---

## Features and functionality

- **Account system** - register, log in, log out and persistent sessions with a JWT stored in an `httpOnly` cookie.
- **Per-user application tracking** - create, view, update and delete applications. Every query is scoped to the signed-in user, so one user can never read or modify another user's data.
- **Hiring pipeline** - `Applied`, `Interview`, `Offer`, `Rejected`, `Withdrawn` statuses with colour-coded badges.
- **Dashboard summary** - totals per status, recalculated by the API with a MongoDB aggregation.
- **Search, filter and sort** - search company or role, filter by status, sort by newest/oldest/company/recently updated.
- **Validation on both sides** - Zod schemas on the API, required-field checks and inline errors in the UI.
- **Consistent error handling** - JSON error envelope `{ error: { message, details? } }`, friendly UI alerts.
- **Responsive UI** - works on desktop and mobile widths.

### User workflow

1. Register or sign in.
2. Add an application from the dashboard.
3. Update its status as the process moves forward (edit the card).
4. Use the stats, search and filters to decide what needs a follow-up.
5. Delete applications that are no longer relevant.

---

## Technologies used

| Layer     | Technology                                                                    |
| --------- | ----------------------------------------------------------------------------- |
| Frontend  | React 18, Vite 6, React Router 6, Axios, plain CSS                              |
| Backend   | Node.js (>= 18), Express 4, Mongoose 8, Zod, JSON Web Tokens, bcryptjs, cookie-parser, CORS |
| Database  | MongoDB                                                                       |
| Testing   | Node.js built-in test runner (`node:test`), Supertest, `mongodb-memory-server`  |
| Dev tools | VS Code, Code0 VS Code extension, npm, Docker Compose (optional, for MongoDB)   |

---

## Application architecture

```
+----------------------------+        +---------------------------------------------+
|  client/ (React + Vite)      |        |  server/ (Express)                           |
|                             |        |                                              |
|  pages/  ──> components/    |  /api  |  routes -> middleware -> controllers         |
|      |                      | -----> |                |                             |
|      └──> context/ (auth)   | cookie |         validators (Zod)                     |
|      └──> api/client.js     |        |                |                             |
+----------------------------+        |                v                             |
                                      |         models (Mongoose)                    |
                                      |                |                             |
                                      +----------------+-----------------------------+
                                                       v
                                                   MongoDB
```

- **Routes** declare endpoints and compose middleware.
- **Middleware** handles authentication (`requireAuth`), request validation (`validate`), 404s and the central error handler.
- **Controllers** contain business logic and talk to the models.
- **Models** define schemas, constraints and indexes in MongoDB.
- The Vite dev server proxies `/api` to the Express server, so cookies work on the same origin during development.

### Project structure

```
interntrack/
├── client/                     # React frontend (Vite)
│   ├── index.html
│   └── src/
│       ├── api/client.js       # Axios instance + error helper
│       ├── components/         # Navbar, cards, form modal, badges, route guard
│       ├── context/            # AuthContext (session state)
│       ├── pages/              # Login, Register, Dashboard
│       ├── constants.js
│       ├── App.jsx
│       ├── main.jsx
│       └── styles.css
├── server/                     # Express API
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/         # auth, validate, error handling
│   │   ├── models/             # User, Application
│   │   ├── routes/
│   │   ├── validators/         # Zod schemas
│   │   ├── utils/
│   │   ├── app.js              # Express app (testable, no listening)
│   │   └── index.js            # Entry point: env, DB connection, listen
│   ├── tests/                  # API integration tests
│   └── .env.example
├── docs/screenshots/
├── docker-compose.yml          # Optional local MongoDB
└── README.md
```

---

## Setup and installation

### Prerequisites

- Node.js 18+ and npm
- A MongoDB instance - one of:
  - **Docker**: `docker compose up -d mongo` (from the repository root)
  - **Local install**: MongoDB Community Server running on `mongodb://127.0.0.1:27017`
  - **MongoDB Atlas**: use your connection string as `MONGODB_URI`

### 1. Clone the repository

```bash
git clone https://github.com/<your-username>/interntrack.git
cd interntrack
```

### 2. Start MongoDB (optional, if using Docker)

```bash
docker compose up -d mongo
```

### 3. Set up the backend

```bash
cd server
npm install
cp .env.example .env       # Windows PowerShell: Copy-Item .env.example .env
```

Edit `server/.env`:

| Variable        | Description                                  | Example                              |
| --------------- | -------------------------------------------- | ------------------------------------ |
| `PORT`          | API port                                     | `5000`                               |
| `MONGODB_URI`   | MongoDB connection string                    | `mongodb://127.0.0.1:27017/interntrack` |
| `JWT_SECRET`    | Long random string used to sign sessions      | `a-very-long-random-secret`           |
| `CLIENT_ORIGIN` | Allowed browser origin for CORS               | `http://localhost:5173`               |

Then run the API:

```bash
npm run dev
```

### 4. Set up the frontend

```bash
cd client
npm install
npm run dev
```

---

## Instructions to run the application

1. Make sure MongoDB is running.
2. Start the API: `cd server && npm run dev` → `http://localhost:5000`.
3. Start the UI: `cd client && npm run dev` → `http://localhost:5173`.
4. Open `http://localhost:5173`, create an account and start adding applications.

The Vite dev server proxies `/api/*` to `http://localhost:5000`, so no extra configuration is needed during development.

### Production build (single server)

```bash
cd client && npm run build
cd ../server
NODE_ENV=production npm start   # PowerShell: $env:NODE_ENV="production"; npm start
```

With `NODE_ENV=production`, Express serves the built frontend from `client/dist` and the API from the same origin.

### Running the tests

```bash
cd server
npm test
```

The suite uses `mongodb-memory-server`, so **no local MongoDB is required** (the first run downloads a MongoDB binary). It covers:

- registration, duplicate email, validation errors, login, `/me` and logout
- authentication requirements on protected routes
- application CRUD, defaults, validation, filtering/search, per-user isolation, malformed IDs and stats aggregation

---

## API reference

All endpoints are prefixed with `/api`. Authentication is a cookie (`token`); an `Authorization: Bearer <token>` header also works for API clients.

| Method | Endpoint               | Auth | Description                                  |
| ------ | ---------------------- | :--: | -------------------------------------------- |
| POST   | `/auth/register`       |  -   | Create an account and start a session        |
| POST   | `/auth/login`          |  -   | Start a session                              |
| POST   | `/auth/logout`         |  -   | Clear the session cookie                     |
| GET    | `/auth/me`             |  ✔   | Current user profile                         |
| GET    | `/applications`        |  ✔   | List own applications (`status`, `search`, `sort`) |
| POST   | `/applications`        |  ✔   | Create an application                        |
| GET    | `/applications/stats`  |  ✔   | Counts per status                            |
| GET    | `/applications/:id`    |  ✔   | Get one application                          |
| PATCH  | `/applications/:id`    |  ✔   | Update an application                        |
| DELETE | `/applications/:id`    |  ✔   | Delete an application                        |
| GET    | `/health`              |  -   | Health check                                 |

Errors always look like:

```json
{ "error": { "message": "Validation failed", "details": [{ "path": "company", "message": "Company is required" }] } }
```

---

## Screenshots and demonstration

| Sign in | Create an account |
| :---: | :---: |
| ![Login screen](docs/screenshots/01-login.png) | ![Register screen](docs/screenshots/02-register.png) |

| Dashboard | Filtered by status |
| :---: | :---: |
| ![Dashboard with stats and application cards](docs/screenshots/03-dashboard.png) | ![Dashboard filtered to interviews](docs/screenshots/05-filtered.png) |

| New application | Mobile layout |
| :---: | :---: |
| ![New application form](docs/screenshots/04-new-application.png) | ![Login on a mobile viewport](docs/screenshots/06-mobile-login.png) |

Demo video: `<add a short demo link here if you record one>`

---

## AI development experience - using Code0

During this project I used the **Code0 VS Code extension** ([marketplace link](https://marketplace.visualstudio.com/items?itemName=frigga.code0)) as a development assistant. I used it to understand code, speed up boilerplate, debug issues and review my own work - and I verified every suggestion it gave me by reading the code, running the app and running the test suite.

> **Note to the author:** replace the placeholders below with your real Code0 sessions. Only document things you actually did with Code0 - you must be able to explain every part of the implementation.

### 1. Planning the data model and API surface

- **Context I gave Code0:** the idea for the app and the features I wanted (auth, per-user applications, statuses, stats).
- **How it helped:** it suggested separating the `User` and `Application` collections and helped me sketch the REST endpoints.
- **What I verified independently:** I checked the relations and indexes myself and simplified the schema to only the fields I actually used.
- **Outcome:** the model and route list in `server/src/models` and `server/src/routes`.

### 2. Building the authentication flow

- **Context:** I asked Code0 to help implement cookie-based JWT auth with bcrypt hashing.
- **How it helped:** `[describe what it generated or explained - e.g. the middleware skeleton for requireAuth]`
- **What I verified independently:** `[e.g. tested 401 cases with Postman/curl, confirmed the cookie is httpOnly, wrote integration tests for register/login/logout]`
- **Outcome:** `[what changed in the final code]`

### 3. Debugging a failing test / bug

- **Problem:** `[describe the real bug you hit - e.g. tests failing because of shared database state between test files]`
- **How Code0 helped:** `[what it suggested]`
- **What I verified independently:** `[how you confirmed the fix]`
- **Outcome:** `[result]`

### 4. Building the dashboard UI

- **Context:** `[what you asked for - e.g. the filter toolbar and stats cards]`
- **How it helped:** `[what it produced]`
- **What I verified independently:** `[e.g. checked the Vite build, tried all filters against the API, checked mobile layout]`
- **Outcome:** `[result]`

### 5. Reviewing and refactoring before submission

- **Context:** `[e.g. asked Code0 to review the error handler and the controller duplication]`
- **How it helped:** `[suggestions]`
- **What I verified independently:** `[re-ran the test suite, read every diff]`
- **Outcome:** `[result]`

### What I learned about working with an AI assistant

`[2-3 honest sentences: where it saved time, where it was wrong, how you kept control of the code.]`

---

## Known limitations

- No pagination - a user's full application list is returned (fine for personal use, would need paging at scale).
- One status per application; there is no history/timeline of status changes.
- No password reset, email verification or account deletion yet.
- Sessions are 7-day JWTs in cookies; there is no refresh-token rotation or server-side revocation.
- No resume/file uploads - only text fields and links.
- No live deployment is included by default; the app runs locally (add a deployed link if you host it).

---

## Author

Mansi Patil
