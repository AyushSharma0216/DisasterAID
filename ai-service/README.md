# DisasterAid AI — Inference service

Separate Python/FastAPI service that the Node server talks to over `AI_SERVICE_URL`.
If this service is **not** running, the Node side falls back to a keyword-based
stub so the app keeps working.

## What it does

- `POST /analyze` — text classification (category + severity + confidence), optional CLIP image classification, priority score, keywords, one-line summary.
- `POST /similarity` — embedding-based nearest reports for duplicate detection.
- `POST /summarise` — one-line brief across grouped reports (Anthropic Claude if `ANTHROPIC_API_KEY` is set, otherwise a disciplined template).
- `GET /health` — readiness + which features are live.

## Install (CPU, local)

```bash
cd ai-service
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # macOS/Linux

pip install -r requirements.txt
cp .env.example .env
```

**First boot downloads ~90 MB** for the sentence-transformers model. Subsequent boots are cached.

### Optional · image classification

To let `/analyze` also look at attached photos, uncomment the CLIP block in
`requirements.txt` and reinstall:

```
open-clip-torch==2.26.1
torchvision==0.20.0
Pillow==10.4.0
```

That adds ~600 MB of weights on first run; the service runs fine without it.

## Run

```bash
uvicorn app.main:app --host 0.0.0.0 --port 5057 --reload
```

Then point the Node server at it in `server/.env`:

```
AI_SERVICE_URL=http://127.0.0.1:5057
AI_SERVICE_KEY=dev-ai-service-key
```

## Model version header

`model_version` in every response makes it clear which code path produced the verdict:

- `dai-text-v1` — text embeddings only
- `dai-text-v1+clip` — text + image
- `dai-text-v1+claude` — text + Claude summariser
