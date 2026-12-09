"""Text-embedding classifier for disaster categories and severity.

Uses sentence-transformers (all-MiniLM-L6-v2, ~90MB) to encode the citizen's
description and compare against curated prototype prompts for each class.

The model loads lazily on first use.
"""
from __future__ import annotations
import threading
from typing import List, Tuple

_model = None
_lock = threading.Lock()

CATEGORY_PROTOTYPES: dict[str, List[str]] = {
    "flood": [
        "flooded street with submerged cars",
        "rising floodwater in a neighbourhood",
        "water entering houses through the door",
        "river overflowing its banks",
        "drainage overwhelmed by heavy rain",
    ],
    "fire": [
        "building on fire with smoke and flames",
        "thick smoke rising from a warehouse",
        "wildfire burning through forest",
        "kitchen fire out of control",
        "vehicle on fire",
    ],
    "landslide": [
        "landslide blocking a hill road",
        "mud and rocks sliding down a slope",
        "slope failure after heavy rain",
        "rock fall on a mountain road",
    ],
    "earthquake": [
        "earthquake damage to a building",
        "ground shaking and cracks in walls",
        "seismic tremor felt in the city",
        "collapsed structure after an earthquake",
    ],
    "collapse": [
        "a building wall collapsed onto a street",
        "structural collapse of a floor",
        "cracked building leaning dangerously",
        "scaffolding fell on pedestrians",
    ],
    "road": [
        "road blocked by a fallen tree",
        "multi-vehicle traffic accident",
        "pothole causing accidents",
        "road caved in creating a sinkhole",
    ],
    "other": [
        "general emergency situation requiring help",
        "unspecified incident",
    ],
}

SEVERITY_PROTOTYPES: dict[str, List[str]] = {
    "critical": [
        "people are trapped and need immediate rescue",
        "multiple casualties and severe injuries",
        "life threatening situation ongoing",
        "mass evacuation required",
    ],
    "high": [
        "widespread damage affecting many people",
        "emergency spreading rapidly",
        "serious hazard but no confirmed casualties yet",
        "urgent response required",
    ],
    "medium": [
        "localized problem that needs attention",
        "moderate damage limited to a small area",
        "response needed within the hour",
    ],
    "low": [
        "minor incident, no immediate danger",
        "situation is under control already",
        "small localized issue reported",
    ],
}


def _load_model():
    global _model
    if _model is not None:
        return _model
    with _lock:
        if _model is not None:
            return _model
        from sentence_transformers import SentenceTransformer
        _model = SentenceTransformer("sentence-transformers/all-MiniLM-L6-v2")
    return _model


def _best_match(embedded_query, labels_to_embeddings) -> Tuple[str, float]:
    from sentence_transformers import util
    best_label, best_score = "other", -1.0
    for label, embeds in labels_to_embeddings.items():
        scores = util.cos_sim(embedded_query, embeds)[0]
        s = float(scores.max())
        if s > best_score:
            best_score, best_label = s, label
    # scale cosine from [-1,1] to [0,1]
    conf = max(0.0, min(1.0, (best_score + 1) / 2))
    return best_label, round(conf, 3)


_PROTO_EMB = {}  # lazy cache: {key: {label: tensor}}


def _prototype_embeddings(name: str, prototypes: dict[str, List[str]]):
    model = _load_model()
    if name in _PROTO_EMB:
        return _PROTO_EMB[name]
    out = {}
    for label, texts in prototypes.items():
        out[label] = model.encode(texts, convert_to_tensor=True, normalize_embeddings=True)
    _PROTO_EMB[name] = out
    return out


def classify_category(text: str, hinted: str | None = None) -> Tuple[str, float]:
    text = (text or "").strip()
    if not text:
        return (hinted or "other"), 0.5
    model = _load_model()
    q = model.encode(text, convert_to_tensor=True, normalize_embeddings=True)
    label, conf = _best_match(q, _prototype_embeddings("category", CATEGORY_PROTOTYPES))
    # Reporter hint is a tiebreaker only — if it's clearly a different thing we
    # still trust the model. No artificial confidence floor here (the old code
    # forced ≥70% whenever a user picked something, which lied to dispatchers).
    if hinted and hinted in CATEGORY_PROTOTYPES:
        proto = _prototype_embeddings("category", CATEGORY_PROTOTYPES)
        from sentence_transformers import util
        hinted_score = float(util.cos_sim(q, proto[hinted])[0].max())
        hinted_conf = max(0.0, min(1.0, (hinted_score + 1) / 2))
        # Only swap to the hinted category if the model's top pick is close.
        if hinted_conf > conf - 0.08:
            return hinted, round(hinted_conf, 3)
    return label, conf


def classify_severity(text: str, hinted: str | None = "") -> Tuple[str, float]:
    """MiniLM fallback. The real severity call now goes through
    severity_judge.judge_severity() (Gemini). This runs only when Gemini is
    unavailable, so keep it honest — no auto-escalation.
    """
    text = (text or "").strip()
    if not text:
        return (hinted or "medium"), 0.5
    model = _load_model()
    q = model.encode(text, convert_to_tensor=True, normalize_embeddings=True)
    label, conf = _best_match(q, _prototype_embeddings("severity", SEVERITY_PROTOTYPES))

    # Blend reporter hint — can both raise AND lower by one step when model is
    # unsure. A reporter who picks "low" on site usually knows it's small.
    order = ["low", "medium", "high", "critical"]
    if hinted and hinted in order and conf < 0.75:
        mi, hi = order.index(label), order.index(hinted)
        if abs(mi - hi) <= 1:   # only accept a 1-step disagreement
            return hinted, round((conf + 0.5) / 2, 3)
    return label, conf


def embed(texts: List[str]):
    model = _load_model()
    return model.encode(texts, convert_to_tensor=True, normalize_embeddings=True)
