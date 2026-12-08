# DisasterAid AI — Architecture

> A concise reference for the shipped system. Originally a Stage-1 planning
> document; rewritten after Stage 9 to match what actually lives in the repo.

- **Product** · DisasterAid AI
- **Roles** · Citizen · Authority · Admin
- **Stack** · MERN + separate Python FastAPI AI service (optional) + Leaflet/OSM + Socket.IO
- **Scope guardrail** · Academic capstone. Every selected feature works. AI
  verdicts are labelled estimates, never a dispatch oracle.

---

## 1 · Site map

```
public
├── /                               Landing (7-act scroll story)
├── /platform                       Product overview (features)
├── /about                          Mission, principles, disclaimer
├── /auth/login
├── /auth/register                  Citizen self-serve

citizen  (role: citizen, JWT)
├── /app                            Dashboard · stats + mini map + CTAs
├── /app/report                     File a new emergency report
├── /app/reports                    My reports list
├── /app/reports/:ref               Detail + status timeline
├── /app/nearby                     Nearby incidents map
└── /app/safety                     Field safety guides

authority  (role: authority, JWT)
├── /command                        Overview · stats + ops map + priority queue + live feed
├── /command/map                    Full-screen operations map
├── /command/incidents              All incidents (search / filter)
├── /command/incidents/:ref         Inspector · verify / reject / override / assign
└── /command/analytics              Recharts over live Mongo aggregations

admin
└── /admin                          System console (currently minimal)
```

---

## 2 · Visual language

- **Palette** · `#0D0E10` base, `#141619` graphite, `#F4F2ED` ink,
  `#E77B45` accent (high), `#D94B45` critical, `#D8A54A` warn,
  `#579875` resolved. All severity reds/oranges are *semantic*.
- **Type** · Inter (UI) + Fraunces italic (display accents) + JetBrains Mono
  (coordinates, timestamps, refs).
- **Signature motifs** · coordinate labels (`19.0760° N · 72.8777° E`),
  horizon-rule dividers, severity meters, UTC+IST timestamp pairs, incident
  refs (`EMR-2026-900001`), topographic contour backgrounds.

---

## 3 · Data model

### `users`
```
_id, name, email (unique), phoneNumber, passwordHash,
role: "citizen" | "authority" | "admin",
region, status: "active" | "suspended", lastLoginAt
```

### `emergencyReports`
Each report *is* the incident for the capstone. Future clustering can promote
reports into master incidents; the AI service already returns duplicate hints.

```
_id, ref: "EMR-2026-XXXXXX",
reporterId, anonymous,
category, description, address,
location: { type: "Point", coordinates: [lng, lat] },   // 2dsphere index
media: [{ filename, url, mimeType, kind, size, originalName }],

status:   "submitted" | "analyzed" | "verified" | "assigned" | "in_progress" | "resolved" | "rejected" | "merged",
statusHistory: [{ status, at, byUserId, note }],

aiAnalysis: {
  category, categoryConfidence,
  severity, severityConfidence,
  summary, keywords, priorityScore,
  nearbyCount, modelVersion, processedAt
},

// Authority ops fields
assignedTeam: String,                                   // free-text team name
verifiedByUserId, verifiedAt,
overrides: {
  severity:      { oldValue, newValue, byUserId, at, reason },
  priorityScore: { oldValue, newValue, byUserId, at, reason }
},
resolvedAt, responseTimeS                               // seconds verified → resolved
```

Indexes · `location` 2dsphere · `reporterId + createdAt` · `status + category`
· `aiAnalysis.priorityScore` for queue ordering.

---

## 4 · REST API

All under `/api`. JWT in `Authorization: Bearer …`; refresh in httpOnly cookie.

### Auth
```
POST   /api/auth/register           citizen self-serve
POST   /api/auth/login              → { user, accessToken }
POST   /api/auth/refresh
POST   /api/auth/logout
GET    /api/auth/me
```

### Citizen reports
```
POST   /api/reports                 create + AI classify + duplicate hints
GET    /api/reports/mine            citizen's own reports
GET    /api/reports/nearby          ?lng=&lat=&radiusKm=
GET    /api/reports/:ref            public by reference
```

### Authority incidents
```
GET    /api/incidents               filters: category, severity, status, q, bbox
GET    /api/incidents/queue         AI-ranked open incidents
GET    /api/incidents/:ref
PATCH  /api/incidents/:ref/verify
PATCH  /api/incidents/:ref/reject
PATCH  /api/incidents/:ref/severity        { severity, reason }
PATCH  /api/incidents/:ref/priority        { priorityScore, reason }
PATCH  /api/incidents/:ref/assign          { team }
PATCH  /api/incidents/:ref/status          { status, note }
```

### Analytics
```
GET    /api/analytics/overview
GET    /api/analytics/by-type
GET    /api/analytics/by-severity
GET    /api/analytics/trend?days=14
GET    /api/analytics/response-times?days=14
```

### Uploads
```
POST   /api/uploads                 multipart `files[]`, 25MB × 6, image/video
GET    /uploads/:filename           static media
```

### Realtime (Socket.IO, `/ws`)
JWT handshake. Rooms:
- `role:authority` — authorities and admins
- `citizen:{userId}` — one per citizen
- `incident:{ref}` — anyone inspecting an incident

Events the server emits:
- `incident:created` — fired on citizen report submit
- `incident:updated` — fired on any mutation; `meta.kind` names the change

---

## 5 · AI service (optional)

Separate Python FastAPI service in `ai-service/`. Node calls it via `AI_SERVICE_URL`; falls back to the keyword stub if unreachable.

- `/analyze` — text embeddings classify category + severity (sentence-transformers MiniLM); optional CLIP image classification; Claude-Haiku summary if `ANTHROPIC_API_KEY` is set, otherwise a template
- `/similarity` — embedding cosine + haversine distance for duplicate detection
- `/summarise` — one-line brief across grouped reports
- `/health` — liveness + which features are on

`model_version` in every response identifies the real code path
(`stub-keyword-v1` · `dai-text-v1` · `dai-text-v1+clip+claude`).

---

## 6 · Folder structure

```
.
├── src/                  Vite + React + Tailwind
├── server/               Node + Express + Mongoose + Socket.IO
├── ai-service/           Python + FastAPI (optional)
├── ARCHITECTURE.md       (this file)
└── README.md             run + demo script
```

Full file tree lives in [README.md](README.md).

---

## 7 · Risks & how we handle them

| Risk | Mitigation |
|---|---|
| AI service too heavy for a demo laptop | Node falls back to the keyword stub seamlessly. Models lazy-load; first boot pre-caches. |
| Nominatim rate limits | Client-side debounce + in-memory cache. Production would proxy with a UA. |
| Duplicate false-merges | Merging is *suggested* with a confidence score; manual action required. Original reports preserved. |
| Role boundary bugs | One `requireRole` middleware on every protected route + socket handshake. |
| AI vs reality mismatch | Override is first-class with reason + audit trail. Priority score formula is exposed, not opaque. |
| Scope creep | §13 of the original brief is enforced — no video analysis, no prediction, no complex routing. |

---

## 8 · What this is NOT

An **academic project**. Not a certified emergency-dispatch system. In a real
emergency dial **112** in India. Nothing here replaces trained responders or
official infrastructure.
