# Salon API

A local Node.js API backed by SQLite. Requires Node.js 22.5 or later for the built-in `node:sqlite` module.

```bash
npm run dev
```

The server listens on `http://127.0.0.1:3001`. Its database is created at `data/salon.sqlite` and seeded with sample employees, services, and appointments on first run.

## API

- `GET /api/health` — health check
- `GET /api/bootstrap` — services, employees, and appointments
- `GET /api/availability?date=YYYY-MM-DD&service=Service%20name` — available booking times
- `POST /api/appointments` — create an appointment with automatic or selected-artist assignment
- `PATCH /api/appointments/:id/assignment` — manually assign or unassign an artist
- `PATCH /api/appointments/:id/status` — advance an appointment's status
- `PATCH /api/employees/:id/shift` — start or end an employee's shift

Automatic assignments balance same-day turns among on-shift artists and reject overlapping appointments. The frontend polls shared data every ten seconds.

This demo has no authentication and binds to localhost. Do not expose it directly to the internet.
