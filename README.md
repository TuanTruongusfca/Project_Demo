# Nail Salon

The project is split into separate application folders:

- [`frontend/`](./frontend/) — React and Vite salon website and studio manager.
- [`backend/`](./backend/) — Node API and SQLite database for appointments, availability, and employee shifts.

Requires Node.js 22.5 or later.

## Run locally

Start the backend in one terminal:

```bash
cd backend
npm run dev
```

Start the frontend in a second terminal:

```bash
cd frontend
npm run dev
```

Open the address printed by Vite (usually http://localhost:5173/oms-mvp/). The frontend proxies `/api` requests to the local backend. Shared data is stored in `backend/data/salon.sqlite`.

The backend binds to localhost and has no authentication yet; keep it local and do not expose it directly to the internet.
