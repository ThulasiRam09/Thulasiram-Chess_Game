<div align="center">

<!-- 3D Animated Hero Banner -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:080B14,35:241447,70:8B5CF6,100:22D3EE&height=230&section=header&text=CHESS%20ARENA&fontSize=72&fontColor=FFFFFF&fontAlignY=36&animation=fadeIn&desc=Think%20Ahead.%20Play%20Smart.&descAlignY=58&descSize=22&descColor=A5F3FC" width="100%" alt="CHESS ARENA Banner" />

<!-- Animated Typing Tagline -->
<p align="center">
  <img src="https://readme-typing-svg.demolab.com?font=Space+Grotesk&weight=600&size=22&duration=3000&pause=1000&color=38BDF8&center=true&vCenter=true&width=720&lines=Master+the+Board.+Own+the+Game.;Powered+by+Stockfish+16+NNUE+WebAssembly;Real-Time+Socket.IO+Multiplayer+Rooms;8+Board+Themes+%E2%80%A2+7+Piece+Themes+%E2%80%A2+Custom+Colors" alt="Typing SVG" />
</p>

<!-- Action & Status Badges -->
<p align="center">
  <a href="https://thulasiram-chess-game.onrender.com" target="_blank">
    <img src="https://img.shields.io/badge/LIVE%20DEMO-Launch%20Chess%20Arena-8B5CF6?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Demo" />
  </a>
  <a href="https://github.com/ThulasiRam09/Thulasiram-Chess_Game/stargazers">
    <img src="https://img.shields.io/github/stars/ThulasiRam09/Thulasiram-Chess_Game?style=for-the-badge&color=22D3EE&labelColor=0F172A" alt="Stars" />
  </a>
  <img src="https://img.shields.io/badge/Status-Live%20on%20Render-34D399?style=for-the-badge&logo=render&logoColor=white" alt="Render Status" />
  <img src="https://img.shields.io/badge/License-MIT-38BDF8?style=for-the-badge&labelColor=0F172A" alt="License" />
</p>

<br/>

> **A modern, full-stack dark glassmorphism online chess platform** built with React, TypeScript, Tailwind CSS, Framer Motion, `chess.js`, Stockfish 16 NNUE WASM, Express, Socket.IO, and SQLite / PostgreSQL.

**Play Live:** [https://thulasiram-chess-game.onrender.com](https://thulasiram-chess-game.onrender.com)

<br/>

<img src="./docs/hero-3d-chess.jpg" width="100%" alt="CHESS ARENA 3D Glassmorphism Chessboard" style="border-radius: 16px;" />

</div>

---

## ✨ Highlights & Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🤖 Adaptive Stockfish 16 AI</h3>
      <p>Play offline-capable engine matches directly in the browser via <b>Stockfish 16 NNUE WebAssembly</b> in a dedicated Web Worker.</p>
      <ul>
        <li>5 calibrated tiers: <b>Beginner → Expert</b> (650–2200 ELO)</li>
        <li>Play as White, Black, or Random</li>
        <li><b>Undo (3 per match)</b> &amp; <b>Redo</b> move stack</li>
        <li>Time controls: Bullet, Blitz, Rapid, Classical, Unlimited</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🌐 Real-Time Friend Multiplayer</h3>
      <p>True cross-browser, cross-device multiplayer synced over <b>Socket.IO</b> with <b>authoritative server-side move validation</b>.</p>
      <ul>
        <li>Private 6-character room codes &amp; shareable <code>/game/:code</code> links</li>
        <li>Live synchronized clocks &amp; reconnection handling</li>
        <li>In-game chat, quick messages &amp; live reactions (👍 😊 🤔 😮 GG)</li>
        <li>Draw offers, resign confirmation, 3–2–1 countdown &amp; mutual rematch</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🎨 Custom Board &amp; Piece Studio</h3>
      <p>Personalize your chess experience with a <b>live miniature preview board</b> before every match — independently per player in multiplayer.</p>
      <ul>
        <li><b>8 Board Themes:</b> Classic, Ocean, Emerald, Sunset, Purple Dream, Midnight, Rose, Neon</li>
        <li><b>7 Piece Themes:</b> Ivory &amp; Charcoal, Gold &amp; Silver, Blue &amp; White, Red &amp; Black, Purple &amp; Cyan, Emerald &amp; Ivory, Custom</li>
        <li>Full <b>HEX Color Pickers</b> for light/dark squares &amp; pieces</li>
        <li>Auto-persisted to profile (auth) or <code>localStorage</code> (guest)</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🛡️ Safety, Privacy &amp; Replays</h3>
      <p>Engineered for a rock-solid competitive experience across desktop, tablet, and mobile.</p>
      <ul>
        <li><b>Accidental Exit Protection:</b> Custom glassmorphism dialog for in-app nav/Back button + native <code>beforeunload</code> guard</li>
        <li><b>Strict Per-User Privacy:</b> Match history &amp; replays are restricted strictly to authenticated match participants (<code>403 Forbidden</code> otherwise)</li>
        <li><b>Interactive Replay Modal</b> (step <code>|&lt; &lt; &gt; &gt;|</code>) &amp; <b>PGN Download</b></li>
        <li><b>Daily Chess Puzzle Challenge</b> + 7 interactive Academy lessons</li>
      </ul>
    </td>
  </tr>
</table>

---

## ⚔️ Real-Time Multiplayer & AI Showcase

<p align="center">
  <img src="./docs/pieces-3d-duel.jpg" width="100%" alt="3D Chess Knight vs King Neon Duel" />
</p>

---

## 🎨 Theme Gallery

| Board Theme | Palette | Piece Theme | Style |
| :--- | :--- | :--- | :--- |
| **Classic** | Ivory `#F0DFC2` & Dark Brown `#6E4731` | **Ivory & Charcoal** | Crisp high-contrast default |
| **Ocean** | Light Blue `#CFE4FA` & Deep Navy `#234173` | **Gold & Silver** | Metallic championship look |
| **Emerald** | Mint `#C8EEDB` & Forest `#1F5C45` | **Blue & White** | Cool sapphire contrast |
| **Sunset** | Peach `#FADAC1` & Burnt Orange `#B45328` | **Red & Black** | Bold crimson & obsidian |
| **Purple Dream** | Lavender `#E4DCF7` & Deep Purple `#4B2F7D` | **Purple & Cyan** | Neon cyberpunk flair |
| **Midnight** | Light Grey `#CBD5E1` & Charcoal `#2D3748` | **Emerald & Ivory** | Refined botanical tone |
| **Rose** | Soft Pink `#F8D7E1` & Burgundy `#7C2845` | **Custom Picker** | Unlimited user colors |
| **Neon** | Electric Cyan `#67E8F9` & Dark Violet `#2E1065` | — | Vivid glassmorphism glow |

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React + TypeScript + Vite)"]
        UI["Glassmorphism UI\n(Tailwind + Framer Motion)"]
        Board["Interactive 8×8 Board\n(Pointer Drag & Tap)"]
        SF["Stockfish 16 NNUE\n(WebAssembly Worker)"]
        Exit["ExitGuard & Settings\n(Theme Sync)"]
    end

    subgraph Server["Backend (Node.js + Express + Socket.IO)"]
        API["REST API\n(Auth, Profile, Replays, Stats)"]
        WS["Authoritative Room Engine\n(Server chess.js + Clocks)"]
        DB[("SQLite (node:sqlite)\nor PostgreSQL / Supabase")]
    end

    UI --> Board
    Board --> SF
    UI --> API
    Board <-->|Real-Time Events| WS
    API --> DB
    WS --> DB
```

---

## 🛠️ Tech Stack

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Framer_Motion-11-FF0080?style=flat-square&logo=framer&logoColor=white" alt="Framer Motion" />
  <img src="https://img.shields.io/badge/Socket.IO-4-010101?style=flat-square&logo=socketdotio&logoColor=white" alt="Socket.IO" />
  <img src="https://img.shields.io/badge/Express.js-4-000000?style=flat-square&logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/Stockfish_16-WASM-8B5CF6?style=flat-square" alt="Stockfish" />
  <img src="https://img.shields.io/badge/PostgreSQL_%2F_SQLite-Ready-336791?style=flat-square&logo=postgresql&logoColor=white" alt="Database" />
</p>

---

## 📁 Project Structure

```text
Thulasiram-Chess_Game/
├── public/
│   ├── favicon.svg              # Custom vector knight favicon
│   └── stockfish/               # Stockfish 16 NNUE single-threaded WASM + worker
├── server/
│   ├── config/                  # env.ts, db.ts (SQLite/Postgres), schema.sql
│   ├── controllers/             # auth, user, game REST controllers
│   ├── middleware/              # JWT auth & global error handler
│   ├── models/                  # userModel & gameModel SQL queries
│   ├── routes/                  # /api/auth, /api/users, /api/games
│   ├── services/                # Authoritative real-time roomService
│   ├── sockets/                 # Socket.IO event handlers & reactions
│   └── utils/                   # Elo rating calculator & room code generator
├── src/
│   ├── components/              # ChessBoard, ChessPieceSvg, BoardCustomizer, Navbar, Modals
│   ├── context/                 # AuthContext, SettingsContext, ExitGuardContext, ToastContext
│   ├── pages/                   # Home, Play, ComputerGame, FriendGame, Profile, Leaderboard, Learn
│   ├── services/                # api.ts, socket.ts, stockfishService.ts
│   ├── types/                   # Shared TypeScript definitions
│   └── utils/                   # Themes, captured pieces, Web Audio soundManager
├── Dockerfile                   # Containerized production build
├── railway.json                 # Railway deployment config
└── render.yaml                  # Render Blueprint (Free Tier)
```

---

## 🚀 Getting Started Locally

### Prerequisites
- **Node.js** `>= 22.5.0` (Node 24 recommended for native `node:sqlite`)
- **npm** `>= 10`

### Installation & Run

```bash
# 1. Clone the repository
git clone https://github.com/ThulasiRam09/Thulasiram-Chess_Game.git
cd Thulasiram-Chess_Game

# 2. Install dependencies
npm install

# 3. Start frontend (5173) and backend (4000) together
npm run dev
```

Open **http://localhost:5173** in your browser!

### Production Build

```bash
npm run build:all
npm start
```

---

## 🔐 Environment Variables

Copy `.env.example` to `.env` if you want to customize settings or connect **PostgreSQL / Supabase**:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `PORT` | `4000` | Express & Socket.IO server port |
| `NODE_ENV` | `development` | `development` or `production` |
| `JWT_SECRET` | dev fallback | Strong secret key for signing JWTs |
| `DATABASE_URL` | *(empty)* | Optional PostgreSQL / Supabase URL (uses local SQLite if empty) |
| `CLIENT_URL` | `http://localhost:5173` | Allowed frontend CORS origin |

---

## ☁️ Deployment

This app deploys as a single Node.js web service (serving both the compiled React frontend and Socket.IO backend):

- **Render (Live):** Deployed automatically from [render.yaml](render.yaml) → **[https://thulasiram-chess-game.onrender.com](https://thulasiram-chess-game.onrender.com)**
- **Railway / Docker:** Ready via [Dockerfile](Dockerfile) and [railway.json](railway.json)

---

## 🔐 Security & Privacy Highlights

- Passwords hashed with **`bcryptjs`** — never stored in plain text.
- Server-side **chess.js** move & turn validation prevents illegal or spoofed moves in multiplayer.
- **Strict data isolation:** `GET /api/games/:gameId` requires authentication and verifies participant ownership before returning replay moves or PGNs (`403 Forbidden` for non-participants).
- Public **Leaderboard** exposes only anonymized competitive metrics (username, avatar, rating, W/L/D counts, win percentage).

---

<div align="center">

<!-- 3D Wave Footer -->
<p>Built with ♟️ by <a href="https://github.com/ThulasiRam09"><b>ThulasiRam09</b></a></p>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:22D3EE,50:8B5CF6,100:080B14&height=120&section=footer" width="100%" alt="Footer Wave" />

</div>
