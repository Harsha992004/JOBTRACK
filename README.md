# JobTrack 2.0 — Job Application Tracker

A full-stack MERN application for tracking job applications: dashboard analytics, search/filter/sort, status history, interview scheduling, follow-up reminders, CSV/Excel export, and a calendar view.

## Tech Stack

- **Frontend:** React 18, Vite, React Router 7, Tailwind CSS 4, Recharts, Axios
- **Backend:** Node.js, Express 4, Mongoose 8
- **Database:** MongoDB Atlas
- **Security:** Helmet, CORS, `express-mongo-sanitize`, `express-rate-limit`
- **Export:** `exceljs` (XLSX), built-in CSV generation
- **Tests:** Vitest + Supertest (backend), Vitest + Testing Library (frontend), Playwright (E2E)

## Project Structure

```
JOB TRACK/
├── backend/            # Express API (port 5000)
│   ├── app.js          # Express app + middleware + routes
│   ├── server.js       # Entry point, optional Mongo connect
│   ├── models/Job.js   # Mongoose schema + indexes
│   ├── routes/jobs.js  # /api/jobs endpoints
│   └── tests/jobs.test.js
├── frontend/           # React + Vite app (port 5173)
│   ├── src/
│   │   ├── api.js            # Axios client + field mapping
│   │   ├── context/          # Global app state
│   │   ├── pages/            # Dashboard, Applications, Detail, Calendar, Add/Edit
│   │   ├── components/       # Charts, forms, dialogs, etc.
│   │   └── test/             # Vitest unit tests
│   ├── tests/e2e/jobtrack.spec.js
│   ├── playwright.config.js
│   └── vitest.config.js
├── .gitignore
└── README.md
```

## Prerequisites

- Node.js v18+
- npm
- MongoDB Atlas account (required for job data features)

## Getting Started

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env   # then fill in MONGO_URI
npm run dev            # starts on http://localhost:5000 with auto-reload
```

Backend environment variables (`backend/.env`):

| Variable        | Description                                        | Example                                   |
| --------------- | -------------------------------------------------- | ----------------------------------------- |
| `PORT`          | API port                                           | `5000`                                    |
| `MONGO_URI`     | MongoDB connection string                          | `mongodb+srv://user:pass@cluster/db`      |
| `CORS_ORIGIN`   | Comma-separated allowed frontend origins           | `http://localhost:5173`                   |
| `RATE_LIMIT_MAX`| Max API requests per 15 min per IP                 | `300`                                     |
| `SMTP_HOST`     | SMTP server for reminder emails                    | `smtp.gmail.com`                          |
| `SMTP_PORT`     | SMTP port (`465` = SSL, otherwise STARTTLS)        | `587`                                     |
| `SMTP_USER`     | SMTP login (also used as `EMAIL_FROM` fallback)    | `you@gmail.com`                           |
| `SMTP_PASS`     | SMTP password / app password                       | `xxxx xxxx xxxx xxxx`                     |
| `EMAIL_FROM`    | Sender address shown on reminder emails            | `JobTrack <you@gmail.com>`                |

Notes:

- The server starts even without `MONGO_URI` (health check works), but all `/api/jobs` endpoints need MongoDB.
- `server.js` sets DNS servers to `8.8.8.8`/`1.1.1.1` to work around Atlas SRV lookup issues on some networks.
- **Email reminders:** applications can store an `email` address. A scheduler checks hourly (and once ~30s after boot) for interviews/follow-ups happening *tomorrow* and emails a reminder to that address. Reminders are skipped unless `SMTP_USER` + `SMTP_PASS` are set, and each reminder is sent at most once per event (tracked in the job's `reminderLog`). For Gmail, use an [App Password](https://myaccount.google.com/apppasswords), not your login password.

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL points to the backend
npm run dev            # starts Vite dev server on http://localhost:5173
```

Frontend environment variables (`frontend/.env`):

| Variable       | Description                  | Example                      |
| -------------- | ---------------------------- | ---------------------------- |
| `VITE_API_URL` | Backend API base URL         | `http://localhost:5000/api`  |

## API Endpoints

Base URL: `http://localhost:5000/api`

| Method | Endpoint              | Description                                                        |
| ------ | --------------------- | ------------------------------------------------------------------ |
| GET    | `/health`             | Health check — returns API status                                  |
| GET    | `/jobs`               | List applications. Supports `q`, `status`, `source`, `priority`, `from`, `to`, `sort`, and opt-in `page`/`limit` pagination |
| GET    | `/jobs/stats`         | Dashboard aggregates: `byStatus`, `monthly` (latest 12), `total`, `upcomingInterviews`, `followUpsDue`, `byCompany`, `bySource`, `byPriority` |
| GET    | `/jobs/export`        | Export all applications — `?format=csv` (default) or `?format=xlsx` |
| GET    | `/jobs/:id`           | Get a single application                                           |
| POST   | `/jobs`               | Create an application (seeds `statusHistory`)                      |
| PUT    | `/jobs/:id`           | Full update (all required fields)                                  |
| PATCH  | `/jobs/:id`           | Partial update; changing `status` appends to `statusHistory` via `statusNote` |
| DELETE | `/jobs/:id`           | Delete an application                                              |

Notes:

- `GET /jobs` returns a plain array unless `page` is provided, then it returns `{ jobs, total, page, limit, totalPages }`.
- Sortable fields are whitelisted: `applicationDate`, `companyName`, `jobRole`, `location`, `status`, `salary`, `createdAt`, `updatedAt`. Prefix with `-` for descending.
- Client-sent `statusHistory`/`statusNote`/`_id`/`__v` are stripped server-side; status history is managed by the API.

## Features

- Dashboard: stat cards, status pie chart, monthly + weekly bar charts, funnel, top companies/sources/priority, rate analytics (success, interview conversion, response, win rate)
- Applications: server-side search, filters (status/source/priority/date range), sorting, pagination, CSV/XLSX export
- Detail page: status timeline + status updates, interview details, follow-up date, delete confirmation
- Calendar view of interviews and follow-ups
- Add/Edit form with validation, tags, interview and follow-up fields
- Dark mode persisted in `localStorage`
- Responsive layout, skeleton loading, error boundary, toast notifications

## Testing

### Backend

```bash
cd backend
npm test        # Vitest + Supertest, mocks Mongoose — no DB needed
```

### Frontend unit tests

```bash
cd frontend
npm test        # Vitest (excludes Playwright specs)
npm run test:unit
```

### Playwright E2E

E2E tests run against the real backend + MongoDB Atlas and create/delete one test application.

```bash
cd frontend
npx playwright install chromium   # one-time browser install
npm run test:e2e
```

`npm run test:e2e` automatically starts both servers:

- **Frontend** on `:5173` (reuses an already-running dev server if present)
- **Backend** on `:5000` via `npm start` — Playwright always starts its own backend (`reuseExistingServer: false`) so a dev server pointed at production data is never reused

The backend is launched with `MONGO_URI` rewritten to an isolated **`jobtrack-e2e`** database, derived from `backend/.env` at runtime — credentials are never stored in source files, and the suite never touches the `jobtrack` database. Make sure no other process is using port `5000` before running E2E.

## Scripts

| Folder    | Command            | Description                                  |
| --------- | ------------------ | -------------------------------------------- |
| backend   | `npm run dev`      | Start server with `--watch`                  |
| backend   | `npm start`        | Start server                                 |
| backend   | `npm test`         | Run Vitest/Supertest suite                   |
| frontend  | `npm run dev`      | Start Vite dev server                        |
| frontend  | `npm run build`    | Production build to `dist/`                  |
| frontend  | `npm run preview`  | Preview production build                     |
| frontend  | `npm test`         | Run Vitest unit tests                        |
| frontend  | `npm run test:unit`| Run Vitest unit tests (same as `npm test`)   |
| frontend  | `npm run test:e2e` | Run Playwright E2E suite                     |

## Verification

1. Start backend: `cd backend && npm run dev`
2. Check API: open http://localhost:5000/api/health — should return `{"status":"ok",...}`
3. Start frontend: `cd frontend && npm run dev`
4. Open http://localhost:5173 — dashboard should load applications from the API
