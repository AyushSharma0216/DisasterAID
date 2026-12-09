# DisasterAid AI

AI-powered disaster reporting and dispatch for cities. Citizens file emergencies through a photo + description + GPS flow; AI classifies, triages, and screens fakes; authorities verify, assign responders, and track incidents end-to-end on a live map.

Built as a capstone project — MERN + Python FastAPI + Google Gemini.

---

## What makes it interesting

- **Multi-model AI pipeline** — MiniLM for fast text classification, Gemini 3.5 Flash Lite for severity judgement, incident summaries, fake-report detection and a live safety chatbot. Each stage has a rule-based fallback, so nothing hard-fails without network.
- **Honest severity + priority** — severity goes through Gemini with an explicit "when in doubt pick LOWER" rubric; priority uses a rebalanced `SEV_BASE` table (low=10, medium=30, high=55, critical=78) with small adjustments for keywords/media/urgency. Replaced a flat `40 + sev×14` formula that inflated everything to critical.
- **Fake-report defence with reasons** — Gemini cross-checks description + claimed category + image together. A verdict of `suspicious` or `likely_fake` is only kept if Gemini can cite concrete reasons from the content ("description mentions bananas, not fire", "image shows Spider-Man collage, not a fire scene"). Honesty guards downgrade to `genuine` when there are no specific reasons, when confidence < 40%, or when reasons are generic hedges. Priority is damped automatically when kept; the reason is surfaced on the queue row, map popup, all-incidents list, Overview toast and Inspector panel.
- **Reporter contact built in** — every incident shows the reporter's name, warning count, clickable email (`mailto:`) and phone (`tel:`), plus a *Full profile* button that opens the full `UserDetailDrawer` (contact + copy buttons, warning history, every report they've ever filed, SOS count, moderation actions) without leaving the incident.
- **One-tap SOS** — panic button fires a critical-severity report with GPS only, rendered as a pulsing red `SOS` chip across every authority view.
- **Progressive moderation** — authorities issue warnings to citizens; 3 warnings = auto-ban; banned users are kicked from their live sockets immediately and shown a block screen on next login. Authorities can unban with a fresh slate.
- **Live notifications** — persistent inbox (last 50) + pulsing red bell for citizens; every status change, warning, ban and restore lands as a toast and as a bell entry. When a warning or ban is issued from an incident inspector, the related EMR ticket id is embedded in the notification.
- **Map discipline** — only `verified`, `assigned` and `in_progress` reports are ever drawn as pins. Submitted/analyzed/rejected/resolved are hidden so the live ops map is always a true active-emergency board, not a dump.
- **Asymmetric transparency** — authorities see confidence scores, priority, fake verdict, model version. Citizens see none of that: knowing you were flagged as fake just teaches repeat fakers how to pass. Resolved incidents show every pipeline step as a green check on the citizen's report page.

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
| Text classification | `all-MiniLM-L6-v2` (local, 22M params) | Category + severity baseline with confidence scores (no artificial floor) |
| **Severity judgement** | Gemini text | Re-evaluate severity against an explicit rubric that says "when in doubt pick LOWER", with examples of language that lowers ("small", "already contained") vs raises ("trapped", "spreading"). Returns `severity`, `confidence`, `reasoning`, `urgent_flag`. Falls back to MiniLM severity on network failure. |
| Summary | Gemini text | One-line dispatch headline grounded in the actual street address |
| **Fake detection** | Gemini multimodal | Cross-check description + category + image together → `genuine / suspicious / likely_fake` with mandatory concrete reasons. Honesty guards downgrade to `genuine` when reasons are empty, confidence < 0.4, or reasons are generic hedges ("vague", "unclear"). |
| Priority | heuristic scoring | `SEV_BASE[severity] + min(keywords,5)×2 + min(media,3)×2 + (image_boost ? 5 : 0) + (urgent_flag ? 10 : 0)`, damped ×0.35–×0.7 for fake/suspicious verdicts, clamped `[0,100]` |
| Safety chatbot | Gemini text | Live Q&A for citizens on `/app/safety` |

**`SEV_BASE` baseline:** `low=10, medium=30, high=55, critical=78`. Observed real spread after the rebalance: tiny puddle ~5, small put-out fire ~14, rising water ~57, visible collapse ~84, mass fire with trapped people ~94.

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
- Overview — live priority queue, ops map, recent activity, fake-flag toasts with reason inline
- Full map — all active (verified+) incidents
- All incidents — searchable table with status filters; trust chip + reason line replace the description preview when flagged
- **Citizens** — moderation table, click any row → full detail drawer with their reports, warnings history, and warn / ban / unban actions
- Analytics — response times, categories, trends
- Incident inspector — verify, reject, assign, status, severity/priority overrides, `Warn reporter` / `Ban reporter` buttons that pre-fill the EMR ref, and a **Reporter card** with clickable email/phone and a one-click *Full profile* drawer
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
│           ├── severity_judge.py   # Gemini severity with "pick lower when unsure" rubric
│           ├── gemini_client.py
│           ├── fake_detector.py    # multimodal, with empty-reasons honesty guards
│           ├── priority.py         # SEV_BASE-driven score
│           └── summariser.py       # grounded in the real address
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
    │   ├── command/       # CommandShell · OpsMap · PriorityRow · UserDetailDrawer
    │   ├── common/        # NotificationBell, AccountListener, SosBadge, TrustFlag, ToastHost, …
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

A clean 4-way split for team defence — each module is independent enough for one person to own end-to-end, with clear seams between them:

### Module 1 — Citizen Experience
- Pages: `src/pages/citizen/*`, `src/pages/auth/*`
- Components: `NearbyMap`, `NotificationBell`, `AccountListener`, `SeverityMeter`
- State: `store/auth.js`, `store/notifications.js`
- Ships: SOS, report form, live status timeline with green checkmarks on resolved, personal inbox, banned-user lockout UX, profile editing

### Module 2 — Authority Command Center
- Pages: `src/pages/command/*`
- Components: `src/components/command/*` — OpsMap, PriorityRow, UserDetailDrawer, ActionModal, ModerateReporter
- Ships: live priority queue + map, Incident Inspector with AI summary & overrides, status transitions, assignment, moderation (warn/ban/unban), reporter contact card, live SOS/fake toasts

### Module 3 — Backend & Realtime Platform
- `server/src/routes/`, `models/`, `middleware/`, `sockets/`, `services/aiClient.js`
- Ships: JWT + httpOnly refresh, `403 account_blocked` flow, 2dsphere geospatial index, progressive moderation (`disconnectSockets(true)` kick), socket event fan-out, Multer upload pipeline, Nominatim reverse-geocoding, bridge to the AI service

### Module 4 — AI Intelligence Pipeline
- `ai-service/app/routes/analyze.py`, `app/services/*`
- `text_classifier.py` · `severity_judge.py` · `fake_detector.py` · `summariser.py` · `priority.py` · `gemini_client.py`
- Ships: honest severity (no 70% floor hack), fake detection with mandatory concrete reasons, priority dampening for flagged reports, Gemini + MiniLM fallback chain, graceful timeouts, model-version transparency string

### Seams between modules (contracts to write first)
| Boundary | Contract | Owner |
|---|---|---|
| M1 ↔ M3 | REST `/api/reports`, `/api/auth/*`, `/api/notifications` | M3 |
| M2 ↔ M3 | REST `/api/incidents/*`, `/api/users/*` + Socket.IO events | M3 |
| M3 ↔ M4 | HTTP `POST /analyze`, `/similarity`, `/summarise` | M4 |
| Any ↔ realtime | Socket.IO room names (`role:authority`, `citizen:{id}`, `incident:{ref}`) & payload shape | M3 |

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
