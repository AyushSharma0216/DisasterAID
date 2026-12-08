from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .routes import analyze, similarity, summarise, health
from .config import settings

app = FastAPI(title="DisasterAid AI", version="0.1.0")

# The Node server talks to this directly over the dev network.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:4000", "http://127.0.0.1:4000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(analyze.router)
app.include_router(similarity.router)
app.include_router(summarise.router)


@app.on_event("startup")
def _preload():
    # Warm the text model so the first real request is quick.
    try:
        from .services import text_classifier
        text_classifier.classify_category("preload")
        print("[ai] text model warmed")
    except Exception as e:
        print(f"[ai] warmup failed: {e}")
    print(f"[ai] service ready on :{settings.port}")
