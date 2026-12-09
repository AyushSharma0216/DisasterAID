# DisasterAid AI

AI-powered disaster reporting and dispatch for cities. Citizens file emergencies through a photo + description + GPS flow; AI classifies, triages, and screens fakes; authorities verify, assign responders, and track incidents end-to-end on a live map.

Built as a capstone project — MERN + Python FastAPI + Google Gemini.

---

## What makes it interesting

- **Multi-model AI pipeline** — MiniLM for fast text classification, CLIP-free zero-shot image analysis, Gemini 3.5 Flash Lite for summaries, image verdict, fake-report detection and a live safety chatbot.
- **Fake-report defence** — Gemini cross-checks description + claimed category + image together. If a citizen files `category=fire` with a Spider-Man photo and description "I love banana", the report is flagged `likely_fake`, priority is damped automatically, and a red banner is shown only to the authority (not to the citizen — no feedback loop for repeat fakers).
- **One-tap SOS** — panic button fires a critical-severity report with GPS only, rendered as a pulsing red `SOS` chip across every authority view.
- **Progressive moderation** — authorities issue warnings to citizens; 3 warnings = auto-ban; banned users are kicked from their live sockets immediately and shown a block screen on next login. Authorities can unban with a fresh slate.
- **Live notifications** — persistent inbox (last 50) + pulsing red bell for citizens; every status change, warning, ban and restore lands as a toast and as a bell entry. When a warning or ban is issued from an incident inspector, the related EMR ticket id is embedded in the notification.
- **Map discipline** — only `verified`, `assigned` and `in_progress` reports are ever drawn as pins. Submitted/analyzed/rejected/resolved are hidden so the live ops map is always a true active-emergency board, not a dump.

---

## Architecture

```
┌──────────────────────────┐          ┌──────────────────────────┐
│  React + Vite (client)   │ ◄──WS──► │  Node + Express (server) │
│  TailwindCSS · Zustand   │ ──REST──►│  JWT auth · Socket.IO    │
│  react-leaflet           │          │  Mongoose + MongoDB      │
└──────────────────────────┘          └────────────┬─────────────┘
                                                   │ HTTP
                                                   ▼
                                      ┌──────────────────────────┐
                                      │  Python FastAPI (ai)     │
                                      │  sentence-transformers   │
                                      │  Gemini 3.5 Flash Lite   │
                                      └──────────────────────────┘
```

**Three processes** run during a demo:
1. **Node backend** — `server/` — REST API, Socket.IO, Mongo persistence, orchestrates AI calls
2. **Python AI service** — `ai-service/` — classical NLP + Gemini wrappers
3. **Vite dev server** — root — React UI

---

## AI pipeline (per report)

| Stage | Model | Job |
|---|---|---|
| Text classification | `all-MiniLM-L6-v2` (local, 22M params) | Category + severity with confidence scores |
| Image verdict | Gemini vision | One-line description: *"Visible flames on 2nd floor, no fire brigade on scene"* |
| Summary | Gemini text | 15-word dispatch headline |
| **Fake detection** | Gemini multimodal | Cross-check description + category + image together → `genuine / suspicious / likely_fake` with structured reasons |
| Priority | heuristic scoring | `40 + severity×14 + keywords×2 + media×2 + image_boost×4`, damped for fake/suspicious verdicts |
| Safety chatbot | Gemini text | Live Q&A for citizens on `/app/safety` |

Every Gemini call has a graceful fallback — the app degrades to MiniLM-only if the API is unreachable, so nothing hard-fails.

---

## User roles

### Citizen (`/app`)
- Dashboard with "Report an emergency" and "One-tap SOS" cards
- Report form: category · description · photo/video · GPS · reverse-geocoded address
- My reports (tracked by EMR-YYYY-NNNNNN), nearby incidents map, safety guides
- Live Google-Maps-style "You are here" blue dot on every map
- Notification bell with persistent inbox + unread badge
- Profile page: stats, warnings (if any), password change

### Authority / Dispatcher (`/command`)
- Overview — live priority queue, ops map, recent activity
- Full map — all active (verified+) incidents
- All incidents — searchable table with status filters
- **Citizens** — moderation table, click any row → full detail drawer with their reports, warnings history, and warn / ban / unban actions
- Analytics — response times, categories, trends
- Incident inspector — verify, reject, assign, status, severity/priority overrides, and `Warn reporter` / `Ban reporter` buttons that pre-fill the EMR ref
- Profile — lifetime dispatch stats + recent activity log

### Admin (`/admin`)
- Reserved role; most moderation is done by authorities

---

## Features — complete list

**Reporting**
- Multi-step report form with live validation
- Photo/video upload (25 MB · 6 files max)
- GPS + reverse geocoding (Nominatim)
- AI severity hint (`Let AI decide` + explicit overrides)
- One-tap SOS with GPS-only critical submission

**AI**
- MiniLM category + severity classification (384-dim embeddings)
- Gemini vision image verdict
- Gemini summary
- **Fake detection** with priority damping
- Keyword extraction
- Live safety chatbot

**Live updates**
- Socket.IO rooms: `role:authority`, `citizen:{id}`, `incident:{ref}`
- Status changes push toasts + notification bell entries
- Authority Overview flashes new-report toasts (red `SOS · {category}` for SOS)
- Citizen inbox persists last 50, deep-links to the related report

**Moderation**
- 3-warning auto-ban
- Manual ban / unban with reason
- Warnings issued from a specific incident embed the EMR ref in the notification
- Banned users are disconnected live and blocked on next login with a visible reason
- Unban clears all warnings (fresh slate)

**Map / dispatch**
- Severity-coloured teardrop markers
- Only `verified | assigned | in_progress` reports are drawn
- SOS reports get a pulsing red chip in every list + popup
- Full-screen map at `/command/map`

**Account**
- JWT + httpOnly refresh cookie
- Separate profile pages for citizen and authority
- Change password, update name/phone/region
- Live stats on both profiles

---

## Getting started

### Prerequisites
- Node 20+
- Python 3.11+
- MongoDB running locally on `:27017`
- (optional) Gemini API key from https://aistudio.google.com/apikey

### Install

```bash
# root — client
npm install

# backend
cd server && npm install && cp .env.example .env

# AI service
cd ../ai-service
python -m venv .venv
.venv\Scripts\activate       # Windows
# source .venv/bin/activate  # macOS/Linux
pip install -r requirements.txt
cp .env.example .env
```

Fill in `GEMINI_API_KEY` in both `server/.env` and `ai-service/.env` if you want the full AI pipeline. Without it, the app runs in MiniLM-only mode.

### Run (3 processes)

```bash
# terminal 1 — AI service
cd ai-service && .venv\Scripts\python -m uvicorn app.main:app --port 5057

# terminal 2 — backend
cd server && npm run dev

# terminal 3 — client
npm run dev
```

Open http://localhost:5173.

### Seed accounts

| Role | Email | Password |
|---|---|---|
| Citizen | `citizen@disasteraid.local` | `password123` |
| Authority | `authority@disasteraid.local` | `password123` |

---

## Key API routes

**Auth** (`/api/auth`)
- `POST /register`, `POST /login`, `POST /refresh`, `POST /logout`
- `GET /me`, `PATCH /me`, `POST /change-password`

**Reports** (`/api/reports` — citizen)
- `POST /` — submit, triggers AI pipeline
- `GET /mine`, `GET /mine/stats`
- `GET /nearby?lng=&lat=&radiusKm=`

**Incidents** (`/api/incidents` — authority)
- `GET /`, `GET /queue`, `GET /:ref`
- `PATCH /:ref/verify`, `/reject`, `/assign`, `/status`, `/severity`, `/priority`
- `GET /my-actions` — authority profile stats

**Moderation** (`/api/users` — authority only)
- `GET /`, `GET /:id`
- `POST /:id/warn`, `/ban`, `/unban` — all accept `relatedRef` for EMR linking

**Analytics** (`/api/analytics`)
- Status / category / response-time aggregates

**Chat** (`/api/chat`) — Gemini-backed citizen safety assistant

---

## Socket events

**Server → client**
- `incident:created` — new report (all authority + the citizen + incident room)
- `incident:updated` — any mutation (verify/reject/assign/status/overrides)
- `account:warning` — moderator issued a warning
- `account:banned` — moderator banned; all live sockets of that user disconnected
- `account:restored` — moderator unbanned

**Client → server**
- `incident:watch` / `incident:unwatch` — subscribe to a specific incident

---

## Project structure

```
capstone/
├── ai-service/            # FastAPI + sentence-transformers + Gemini
│   └── app/
│       ├── routes/analyze.py
│       └── services/
│           ├── text_classifier.py
│           ├── gemini_client.py
│           ├── fake_detector.py
│           └── summariser.py
├── server/                # Node + Express + Mongoose + Socket.IO
│   └── src/
│       ├── models/        # User, EmergencyReport, Team
│       ├── routes/        # auth, reports, incidents, users, chat, uploads, analytics
│       ├── sockets/       # room helpers + emitters
│       ├── services/      # aiClient (Node → Python), token, gemini
│       └── middleware/    # auth, validate, requireDb
└── src/                   # React (Vite + TailwindCSS)
    ├── components/
    │   ├── citizen/CitizenShell.jsx
    │   ├── command/CommandShell.jsx · OpsMap.jsx · PriorityRow.jsx
    │   ├── common/        # NotificationBell, AccountListener, SosBadge, ToastHost, …
    │   └── map/           # MapPicker, NearbyMap, YouHere
    ├── pages/
    │   ├── citizen/       # CitizenHome, ReportEmergency, SOS, MyReports, ReportDetail, Nearby, Safety, Profile
    │   ├── command/       # Overview, FullMap, AllIncidents, IncidentInspector, UsersModeration, Analytics, Profile
    │   └── auth/          # Login, Register
    ├── services/          # apiClient, socket, incidentsApi, reportsApi, chatApi, locationApi
    └── store/             # zustand — auth, notifications
```

---

## Team & division (viva)

A clean 4-way split for team defence:

1. **Citizen flow** — report form, SOS, my reports, nearby, safety chatbot, profile, notification bell
2. **Authority flow** — overview, inspector, all incidents, full map, analytics, profile, moderation
3. **AI service** — MiniLM classifier, Gemini client (text + vision + fake detector), priority scoring, summariser
4. **Backend + sockets + moderation** — Node API, Mongo models, JWT, Socket.IO rooms, warn/ban pipeline

---

## Known gaps / future work

- Duplicate detection is computed on the backend but not surfaced in the UI (`findDuplicates` in `aiClient.js`)
- `aiAnalysis.nearbyCount` is frozen at write-time and can inflate priority for stale clusters
- No voice-to-report yet
- No native multi-language support beyond the chatbot picking up the user's language
- Admin role is scaffolded but unused — all moderation is done by authorities

---

## License

Capstone project — not licensed for production use.
