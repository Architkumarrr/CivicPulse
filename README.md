# CivicPulse

CivicPulse is a civic issue reporting app with an Express API and MongoDB persistence.

## Project structure

- `client/`: React frontend, styles, assets, and Vite configuration.
- `server/`: Express API.
- Root: shared npm scripts/dependencies and environment configuration.

## Run locally

1. Start MongoDB locally, or create a MongoDB Atlas database.
2. Copy `.env.example` to `.env` and set `MONGODB_URI` to your connection string.
3. Install dependencies:

```bash
npm install
```

Start both the frontend and backend from the project root with one command:

```bash
npm run dev
```

The frontend is available at `http://localhost:5173`; the Vite server forwards `/api` requests to the backend on port `3000`. To run either service separately:

```bash
npm run dev:client
npm run dev:backend
```

Run a production build with `npm run build`, then start it with `npm start`. On first backend startup, CivicPulse seeds MongoDB's `issues` collection with example reports.

## MongoDB collections

- `issues`: reports, comments, votes, and status/activity updates.
- `users`: citizen profiles, leaderboard metrics, and password hashes.

Citizen signup and login verify passwords on the backend. Administrator sign-in remains a local preview flow, and API authorization is not implemented for all operations; do not expose this app publicly without adding complete authorization.

Gemini-backed assistance is optional; set `GEMINI_API_KEY` in `.env` to enable it. Civic issue classification and summaries have server-side fallback behavior when no key is configured.
