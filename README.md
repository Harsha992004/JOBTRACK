# JobTrack – Job Application Tracker

A full-stack MERN application to track job applications.

## Tech Stack

- **Frontend:** React.js (Vite), Tailwind CSS, Recharts, Axios
- **Backend:** Node.js, Express.js
- **Database:** MongoDB Atlas (Mongoose)

## Project Structure

```
JobTrack/
├── frontend/          # React + Vite app (port 5173)
├── backend/           # Express API server (port 5000)
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

- Node.js v18+
- npm
- MongoDB Atlas account (for database features later)

### Backend Setup

```bash
cd backend
npm install
cp .env.example .env   # then fill in MONGO_URI (optional for now)
npm run dev            # starts server with auto-reload on http://localhost:5000
```

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env   # VITE_API_URL points to the backend
npm run dev            # starts Vite dev server on http://localhost:5173
```

## API Endpoints

| Method | Endpoint        | Description                          |
| ------ | --------------- | ------------------------------------ |
| GET    | `/api/health`   | Health check — returns API status    |

## Verification

1. Start the backend: `cd backend && npm run dev`
2. Test the API: open http://localhost:5000/api/health — you should see a JSON response with `"status": "ok"`.
3. Start the frontend: `cd frontend && npm run dev`
4. Open http://localhost:5173 — the page shows the API status fetched from the backend.

## Scripts

| Folder    | Command         | Description                        |
| --------- | --------------- | ---------------------------------- |
| backend   | `npm run dev`   | Start server with `--watch`        |
| backend   | `npm start`     | Start server                       |
| frontend  | `npm run dev`   | Start Vite dev server              |
| frontend  | `npm run build` | Production build to `dist/`        |
