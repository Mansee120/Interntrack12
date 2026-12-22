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
git clone https://github.com/Mansee120/Interntrack12.git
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

The screenshots above were captured from the running app (desktop and mobile widths).

---

## AI development experience - using Code0

During this project I used the **Code0 VS Code extension** ([marketplace link](https://marketplace.visualstudio.com/items?itemName=frigga.code0)) as a development assistant: to understand the codebase, review security-sensitive code, find test gaps and evaluate refactors. I treated every answer as a suggestion - each one was checked against the actual code before I trusted it.

### 1. Understanding the request flow

- **Context given to Code0:** trace a `GET /api/applications` request from a React page click to MongoDB and back.
- **How it helped:** it read the repository files itself and produced a layer-by-layer walkthrough with a file table - Axios client, Express app, `requireAuth`, route, controller, Mongoose model, MongoDB, JSON response.
- **What I verified independently:** I read `server/src/routes/application.routes.js`, `server/src/middleware/auth.js`, `server/src/controllers/application.controller.js` and `server/src/models/Application.js` myself and confirmed each step; I also checked that the session cookie is `httpOnly` (`auth.controller.js:11`). Its shell commands failed (it used a macOS-style path), so everything it said came from file reads - worth knowing before trusting it.
- **Outcome:** solidified my own understanding of the architecture; no code changes.

### 2. Security review of authentication

- **Context:** asked Code0 to explain the JWT `httpOnly` cookie flow in `middleware/auth.js` and the auth controller, and to list missing checks.
- **How it helped:** it traced the cookie lifecycle (set on login/register, sent automatically, verified in `requireAuth`, cleared on logout) and produced a ranked list of 12 issues - no logout revocation, no rate limiting, no `JWT_SECRET` strength check, duplicated 7-day expiry config, missing security headers.
- **What I verified independently:** I checked every claim against the code - confirmed the real gaps (logout only clears the cookie, `auth.controller.js:46-50`; secret only existence-checked, `index.js:8-11`; expiry duplicated at `auth.controller.js:7,19`), rejected one claim (password rules do exist, `auth.validators.js:6-9`) and pushed back on `sameSite: 'strict'` (the current `'lax'` already blocks cross-site POSTs).
- **Outcome:** triaged into fix-worthy vs. out-of-scope; the accepted items are documented in *Known limitations*.

### 3. Finding test coverage gaps

- **Context:** asked Code0 to read `server/tests/` and list untested edge cases for the applications API, with one test to add.
- **How it helped:** it summarized what is covered (auth, CRUD, validation, per-user isolation, filters, stats) and flagged the gaps - sorting, empty list, invalid status filter, regex/special search input, maxlength - then wrote a concrete sorting test in the suite's existing style.
- **What I verified independently:** I grepped the test file and confirmed `?sort=` is never exercised, so the default newest-first ordering really is unverified; I also checked the proposed test uses the same `agent`/`assert` conventions as the existing tests.
- **Outcome:** a ready-to-add test for default ordering; kept as a follow-up instead of changing the suite at submission time.

### 4. Understanding the dashboard UI

- **Context:** asked Code0 to explain how search, status filter and sorting work in the React client and to suggest a small UI improvement.
- **How it helped:** it traced the state flow - `searchInput` debounced into `filters`, `filters` mapped to query params in `loadApplications`, two selects bound to status/sort - and proposed a clear (×) button inside the search box.
- **What I verified independently:** I read `client/src/pages/DashboardPage.jsx` and confirmed the 300 ms debounce (lines 19-24), the param mapping (26-33) and both selects (125-149); I also confirmed the clear button does not exist yet.
- **Outcome:** clear understanding of the state flow; the UI suggestion is noted as a follow-up, not implemented.

### 5. Reviewing error handling and controller duplication

- **Context:** asked Code0 to review the error middleware and controllers for duplication or weaknesses and propose a concrete refactor with before/after code.
- **How it helped:** it spotted the repeated "validate ObjectId → query scoped to the user → throw 404" block in the get/update/delete handlers and proposed a `findOr404` utility with update/delete variants plus a `NotFoundError` class.
- **What I verified independently:** I counted 3 duplicated blocks, not the 4 it claimed; I noticed its proposal defines `NotFoundError` in two files, which would break `instanceof` matching in the error handler; and I confirmed the existing CastError/ValidationError branches already match its "before" code.
- **Outcome:** sound direction, but not applied - the duplicate-class issue must be fixed first; noted for future cleanup.

### What I learned about working with an AI assistant

Code0 was fastest at reading a lot of code at once and summarizing it - the request-flow walkthrough and the test-gap list would have taken me much longer on my own. It was not always right: it claimed password validation was missing when it exists, overstated a CSRF risk, miscounted duplicated code and proposed a class defined twice. That is exactly why I kept control: every claim was checked against the code (file and line), and nothing it suggested was merged without the test suite passing.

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
