# Thulasiram-Chess_Game (CHESS ARENA)

A full-stack glassmorphism online chess application powered by React, TypeScript, Tailwind CSS, Framer Motion, `chess.js`, Stockfish 16 NNUE WASM, Express, Socket.IO, and PostgreSQL/SQLite.

## Local Development

```bash
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API & Socket.IO: `http://localhost:4000`

## Production Build & Start

```bash
npm run build:all
npm start
```

## Deploy Live (Full-Stack with WebSockets)

Because real-time multiplayer uses persistent Socket.IO WebSockets, deploy as a single Node.js service on **Railway** or **Render**:

### Option 1: Render (Free Tier Blueprint)
1. Push this `chess-arena` folder to a GitHub repository named `Thulasiram-Chess_Game`.
2. In Render, click **New → Blueprint** and select the repo.
3. Render automatically reads `render.yaml`, builds both frontend and backend, and serves the app live at `https://thulasiram-chess-game.onrender.com`.

### Option 2: Railway (Recommended for fast deploys)
1. Install the Railway plugin or push to GitHub and create a new project named `Thulasiram-Chess_Game`.
2. Railway automatically builds using `Dockerfile` and `railway.json`.
3. Optionally attach a PostgreSQL database and set `DATABASE_URL` for persistent cloud storage.

## Environment Variables
See `.env.example` for optional `DATABASE_URL` (Supabase/PostgreSQL), `JWT_SECRET`, and `CLIENT_URL` settings.
