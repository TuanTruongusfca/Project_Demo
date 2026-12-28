# Petal Nail Studio

A responsive nail salon website and studio-management app, built with React and Vite and connected to the shared local salon API.

## Features

- **Salon website:** service menu, nail-art gallery, studio details, and appointment booking.
- **Live appointment booking:** available times come from the API; bookings automatically go to an on-shift artist with the fewest same-day visits and no time conflict. Guests can choose an artist instead.
- **Studio dashboard:** view each employee's turn count and rotation order, manually reassign artists, and move bookings through booked, in-service, and completed.
- **Shift management:** see which employees are on shift and start or end their shifts.
- **Revenue tracking:** completed appointments count toward today's revenue, employee earnings, and a seven-day revenue chart.
- **Shared data:** the website and manager read and update the same SQLite-backed appointments and employee shifts.

## Getting started

You need [Node.js](https://nodejs.org/) 22.5 or later. Start the backend first in another terminal:

```bash
cd ../backend
npm run dev
```

Then run the frontend:

```bash
cd ../frontend
npm run dev
```

Open the local address printed by Vite (usually http://localhost:5173/oms-mvp/). Choose **Team sign in** in the footer to open the studio manager.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build the production site into `dist/` |
| `npm run preview` | Serve the production build locally |

## Tech stack

- [React 18](https://react.dev/) with [Vite 5](https://vite.dev/)
- [Tailwind CSS v4](https://tailwindcss.com/) and custom responsive styling
- [lucide-react](https://lucide.dev/) icons
- Node.js HTTP API and SQLite (`node:sqlite`) for shared data
