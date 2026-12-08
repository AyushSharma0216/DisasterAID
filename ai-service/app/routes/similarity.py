from math import radians, sin, cos, asin, sqrt
from fastapi import APIRouter, Depends, HTTPException, Header
from sentence_transformers import util
from ..schemas import SimilarityRequest, SimilarityResponse, SimilarityHit
from ..config import settings
from ..services import text_classifier

router = APIRouter()


def check_api_key(x_api_key: str | None = Header(default=None, alias="X-API-Key")):
    if x_api_key != settings.api_key:
        raise HTTPException(status_code=401, detail="invalid_api_key")


def haversine_m(a: list[float], b: list[float]) -> float:
    # a, b = [lng, lat]
    lng1, lat1, lng2, lat2 = map(radians, [a[0], a[1], b[0], b[1]])
    dlng = lng2 - lng1
    dlat = lat2 - lat1
    h = sin(dlat/2)**2 + cos(lat1) * cos(lat2) * sin(dlng/2)**2
    return 2 * 6371000 * asin(sqrt(h))


@router.post("/similarity", response_model=SimilarityResponse, dependencies=[Depends(check_api_key)])
def similarity(req: SimilarityRequest):
    if not req.candidates:
        return SimilarityResponse(hits=[], model_version=settings.model_version)

    texts = [req.description] + [c.description or "" for c in req.candidates]
    embs = text_classifier.embed(texts)
    q, cs = embs[0], embs[1:]
    scores = util.cos_sim(q, cs)[0].tolist()

    hits = []
    for cand, raw in zip(req.candidates, scores):
        score = max(0.0, min(1.0, (raw + 1) / 2))
        dist_m = None
        if req.coords and cand.coords:
            dist_m = haversine_m(req.coords, cand.coords)
        is_dup = score > 0.72 and (dist_m is None or dist_m < 800)
        # Same category closer? bump the threshold down a notch.
        if req.category and cand.category == req.category and dist_m is not None and dist_m < 300 and score > 0.6:
            is_dup = True
        hits.append(SimilarityHit(
            ref=cand.ref,
            score=round(float(score), 3),
            distance_m=round(float(dist_m), 1) if dist_m is not None else None,
            is_duplicate=bool(is_dup),
        ))
    hits.sort(key=lambda h: h.score, reverse=True)
    return SimilarityResponse(hits=hits, model_version=settings.model_version)
