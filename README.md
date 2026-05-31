# MERN Task Manager

A simple authenticated task manager built with MongoDB, Express, React, and Node.js. Users can register, log in, and manage tasks across `Todo`, `In Progress`, and `Done`.

## Live Links

- Frontend: https://mern-task-manager-opal.vercel.app
- Backend API: https://mern-task-manager-opal.vercel.app/api

## Features

- Register and login with JWT authentication.
- Create, update, delete, and move tasks between three fixed stages.
- User-owned tasks, so each account only sees its own board.
- Responsive React UI with loading and error states.
- Express API with Mongoose models and a documented in-memory fallback for demos without MongoDB credentials.

## Tech Stack

- Frontend: React 19, Vite, plain CSS, lucide-react
- Backend: Node.js, Express, JWT, bcryptjs
- Database: MongoDB with Mongoose
- Deployment target: Vercel

## Local Setup

```bash
npm install
cp server/.env.example server/.env
npm run dev
```

Open `http://localhost:5173`.

For a real database, set `MONGODB_URI` in `server/.env`. If `MONGODB_URI` is not set, the API uses an in-memory store so the app remains usable for quick review, but data resets when the server restarts.

## Environment Variables

Server:

```bash
PORT=5001
CLIENT_ORIGIN=http://localhost:5173
JWT_SECRET=replace-with-a-long-random-secret
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/task-manager
```

Client:

```bash
VITE_API_URL=
```

Leave `VITE_API_URL` empty when the frontend and API are served from the same origin. Set it only if the API is deployed separately.

## API Endpoints

- `POST /api/auth/register` - create account
- `POST /api/auth/login` - login
- `GET /api/tasks` - list current user's tasks
- `POST /api/tasks` - create task
- `PUT /api/tasks/:id` - update title, description, or stage
- `DELETE /api/tasks/:id` - delete task
- `GET /api/health` - API health and database mode

## Assumptions

- The task stages are fixed to `Todo`, `In Progress`, and `Done`.
- Every task belongs to exactly one authenticated user.
- Password rules are intentionally simple for the assignment: minimum 6 characters.
- The deployed API can run without MongoDB in demo mode, but production usage should configure `MONGODB_URI`.

## Tradeoffs and Technical Decisions

- JWTs are stored in `localStorage` to keep the frontend simple and framework-neutral. For a production app, an HTTP-only cookie session would reduce XSS token exposure.
- The backend is a normal Express app that is also exported through `api/index.js` for Vercel serverless deployment.
- MongoDB is optional at runtime only to make the live deployment reviewable without sharing database credentials. The Mongoose models and MongoDB code path are included and used automatically when `MONGODB_URI` exists.
- The UI uses plain CSS instead of a component library to keep the implementation small and easy to inspect.

## Deployment

The repo is configured for Vercel:

```bash
npm run build
vercel deploy --prod
```

Set these Vercel environment variables for a persistent deployment:

- `JWT_SECRET`
- `MONGODB_URI`

`CLIENT_ORIGIN` is not required when the frontend and API are deployed together on Vercel.
