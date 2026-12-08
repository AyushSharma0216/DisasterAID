from fastapi import APIRouter, Depends, HTTPException, Header
from ..schemas import AnalyzeRequest, AnalyzeResponse
from ..config import settings
from ..services import text_classifier, clip_classifier
from ..services.priority import priority_score
from ..services.summariser import summarise

router = APIRouter()


def check_api_key(x_api_key: str | None = Header(default=None, alias="X-API-Key")):
    if x_api_key != settings.api_key:
        raise HTTPException(status_code=401, detail="invalid_api_key")


# Keyword list used only for the `keywords` field in the response (UI chip row)
_KEYWORDS = [
    "flood","water","submerg","drain","overflow","rain",
    "fire","smoke","burn","flame","blaze","explod",
    "landslide","mudslide","slope","rock","erosion",
    "earthquake","tremor","shaking","seismic","quake",
    "collapse","structure","crack","wall",
    "road","traffic","accident","pothole","tree down",
    "trapped","dying","dead","unconscious","bleeding","casualties","evacuation","critical","fatal",
    "severe","major","large","spread","rapid","serious","multiple","urgent","widespread",
    "small","minor","slight","localized","contained",
]


@router.post("/analyze", response_model=AnalyzeResponse, dependencies=[Depends(check_api_key)])
def analyze(req: AnalyzeRequest):
    text = (req.description or "").strip()

    # Text classification
    cat, cat_conf = text_classifier.classify_category(text, hinted=req.hinted_category)
    sev, sev_conf = text_classifier.classify_severity(text, hinted=req.hinted_severity)

    # Optional image classification — if CLIP is installed AND images are attached,
    # merge its vote into the category decision.
    used_image = False
    if req.image_urls and clip_classifier.available():
        votes: dict[str, float] = {}
        for url in req.image_urls[:3]:
            r = clip_classifier.classify_image_url(url)
            if r:
                k, c = r
                votes[k] = votes.get(k, 0) + c
        if votes:
            img_cat, img_sum = max(votes.items(), key=lambda kv: kv[1])
            used_image = True
            # Image confidence averaged over images sampled
            img_conf = img_sum / len(req.image_urls[:3])
            # Simple fusion: prefer image if its confidence clearly beats text
            if img_conf > cat_conf + 0.08:
                cat, cat_conf = img_cat, round(float(img_conf), 3)
            else:
                cat_conf = round(min(0.99, cat_conf + img_conf * 0.1), 3)

    # Keyword surface for the UI (pure substring match)
    lc = text.lower()
    keywords = [w for w in _KEYWORDS if w in lc]
    # dedupe preserve order
    seen = set(); kw_out = []
    for k in keywords:
        if k not in seen:
            seen.add(k); kw_out.append(k)
    kw_out = kw_out[:8]

    score = priority_score(sev, keyword_hits=len(kw_out), media_count=len(req.image_urls), image_boost=used_image)

    summary, summary_version = summarise([text], category=cat, severity=sev, location=None)

    mv = f"{settings.model_version}{'+clip' if used_image else ''}{'+'+summary_version.split('-')[0] if summary_version != 'template-v1' else ''}"

    return AnalyzeResponse(
        category=cat,
        category_confidence=cat_conf,
        severity=sev,
        severity_confidence=sev_conf,
        summary=summary,
        keywords=kw_out,
        priority_score=score,
        model_version=mv,
        used_image=used_image,
    )
