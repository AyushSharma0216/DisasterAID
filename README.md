# DisasterAid AI

> **Better intelligence. Faster coordination. Stronger disaster response.**
> A capstone project — citizens report, AI classifies, authorities decide.

- **Public landing** — cinematic 7-act scroll story
- **Citizen portal** — report form (media + GPS + Leaflet map), live status, nearby incidents, safety guides
- **Authority Command Centre** — operations map, AI-ranked priority queue, incident inspector with verify / reject / override / assign, Recharts analytics
- **Realtime** — Socket.IO pushes new reports to dispatch and status back to citizens
- **AI engine** — Python FastAPI service with sentence-transformer classification + optional CLIP image reading + optional Claude summariser; falls back to a keyword stub if not installed

---

## Stack

| Layer | Pieces |
|---|---|
| Frontend | React 18 · Vite · Tailwind · Framer Motion · Lucide · React-Leaflet · Recharts · Zustand · Socket.IO client |
| Backend | Node · Express · Mongoose · JWT · bcrypt · Multer · Socket.IO · Zod · Helmet |
| Data | MongoDB (local or Atlas) with 2dsphere geospatial indexes |
| AI (optional) | Python · FastAPI · sentence-transformers · optional OpenCLIP · optional Anthropic API |
| Maps | OpenStreetMap tiles · Nominatim geocoding |

---

## Prerequisites

- **Node.js 20+**
- **MongoDB** running locally on `mongodb://127.0.0.1:27017` (or edit `server/.env` to point at Atlas)
- (Optional) **Python 3.10+** for the real AI service

---

## One-time setup

```bash
# 1 · Install the client
npm install

# 2 · Install the backend and copy env defaults
cd server
cp .env.example .env
npm install
cd ..
```

The backend's `.env.example` holds dev-safe defaults for JWT secrets, MongoDB URI, CORS and the (optional) AI service URL.

---

## Run

```bash
# Terminal 1 · backend  (port 4000, WS on /ws)
cd server
npm run dev         # nodemon
# or: npm start

# Terminal 2 · frontend (port 5173)
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Seed demo data

```bash
cd server

# Seed demo users (citizen · authority · admin, all password: password123)
npm run seed

# Seed a photogenic 14-day Mumbai-area dataset (28 incidents)
npm run seed:demo

# Or do both in one shot
npm run demo
```

| Role | Email | Password |
|---|---|---|
| Citizen | `citizen@disasteraid.local` | `password123` |
| Authority | `authority@disasteraid.local` | `password123` |
| Admin | `admin@disasteraid.local` | `password123` |

---

## Demo walk-through

1. Visit [http://localhost:5173](http://localhost:5173) — scroll the landing page.
2. **Sign in as authority** (quick-fill button on the login page). Land on `/command`:
   - Overview shows live stats, operations map, AI-priority queue, live activity feed
   - Analytics tab has 14 days of volume / severity / response-time charts
   - Click any incident to open the inspector — verify, reject, override severity / priority, assign a team
3. **Open a second browser tab** → sign in as `citizen`. Land on `/app`.
   - Hit "Report emergency". Drop a photo, tap the map (or press "Use GPS"), add a description.
   - Submit. The result view shows the AI verdict.
4. Switch back to the authority tab — a **toast pops in the lower right**: "New *category* · *severity* · *EMR-…·*". The priority queue and stats update without a refresh. The "Live" pill in the topbar is green.
5. Verify the incident in the inspector. In the citizen tab the status chip flips — also without a refresh.

---

## Optional · real AI inference

The Node server already uses the Python AI service when it's reachable and falls back to the keyword stub otherwise. To run it:

```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS/Linux
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --port 5057 --reload
```

First boot downloads ~90 MB (sentence-transformers). Set `ANTHROPIC_API_KEY` in `ai-service/.env` to use Claude for one-line summaries; uncomment the CLIP block in `ai-service/requirements.txt` to enable image classification (adds ~600 MB).

See [ai-service/README.md](ai-service/README.md) for the full API.

---

## Project layout

```
.
├── src/                  Frontend (Vite + React + Tailwind)
│   ├── pages/
│   │   ├── Landing.jsx           · 7-act public landing
│   │   ├── public/               · Platform + About
│   │   ├── auth/                 · Login + Register
│   │   ├── citizen/              · Dashboard · Report · My reports · Detail · Nearby · Safety
│   │   ├── command/              · Overview · Full map · All incidents · Inspector · Analytics
│   │   └── admin/                · System console
│   ├── components/{brand,common,citizen,command,landing,map}
│   ├── services/                 · apiClient · reportsApi · incidentsApi · locationApi · socket
│   ├── routes/                   · AuthRoute · RoleRoute
│   └── store/auth.js             · zustand auth store
│
├── server/               Node + Express + Mongoose + Socket.IO
│   ├── src/config/               · env, db
│   ├── src/models/               · User, EmergencyReport
│   ├── src/middleware/           · auth, validate, upload, error
│   ├── src/routes/               · auth, reports, incidents, uploads, analytics
│   ├── src/services/             · token, aiClient, aiStub
│   ├── src/sockets/              · Socket.IO server + room emitters
│   └── src/seed*.js              · users, demo dataset
│
├── ai-service/           Python FastAPI (optional)
│   └── app/
│       ├── routes/{analyze, similarity, summarise, health}
│       └── services/{text_classifier, clip_classifier, severity, priority, summariser}
│
├── ARCHITECTURE.md       Full stage-1 design document
└── README.md             (this file)
```

---

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` (root) | Start the Vite client on `:5173` |
| `npm run build` | Production build of the client |
| `cd server && npm run dev` | Start the backend with nodemon on `:4000` |
| `cd server && npm run seed` | Create demo user accounts |
| `cd server && npm run seed:demo` | Load the 14-day Mumbai demo dataset |
| `cd server && npm run demo` | Both of the above |
| `cd ai-service && uvicorn app.main:app --port 5057 --reload` | Start the Python AI service |

---

## Not a dispatch system

This is an academic project. In a real emergency dial your country's emergency number — **112** in India. Nothing shown here replaces trained responders or official infrastructure.
