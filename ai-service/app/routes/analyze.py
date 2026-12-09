from fastapi import APIRouter, Depends, HTTPException, Header
from ..schemas import AnalyzeRequest, AnalyzeResponse
from ..config import settings
from ..services import text_classifier, clip_classifier, gemini_client, fake_detector, severity_judge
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

    # Text classification — category stays MiniLM, severity goes through Gemini
    # when available (it actually reads modifiers like "small" / "under control").
    cat, cat_conf = text_classifier.classify_category(text, hinted=req.hinted_category)

    sev_judgment = severity_judge.judge_severity(
        description=text,
        category=req.hinted_category or cat,
        reporter_hint=req.hinted_severity,
    )
    if sev_judgment:
        sev, sev_conf = sev_judgment["severity"], sev_judgment["confidence"]
        urgent_flag = sev_judgment["urgent_flag"]
    else:
        sev, sev_conf = text_classifier.classify_severity(text, hinted=req.hinted_severity)
        urgent_flag = False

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

    # Gemini vision — one short description/verification of the first image
    image_verdict: str | None = None
    used_gemini_vision = False
    if req.image_urls and gemini_client.available():
        prompt = (
            "Look at this emergency report photo. In under 25 words, describe what you see "
            f"and say whether it matches the reporter's claim of a '{cat}' incident. "
            "No preamble. If the image is unclear or empty, say 'unclear image'."
        )
        image_verdict = gemini_client.analyze_image_url(req.image_urls[0], prompt)
        used_gemini_vision = bool(image_verdict)
        if used_gemini_vision:
            used_image = True

    # Fake-report detection — Gemini cross-checks description, category, image
    trust = None
    if gemini_client.available():
        img_for_fake = req.image_urls[0] if req.image_urls else None
        trust = fake_detector.detect_fake(
            description=text,
            claimed_category=req.hinted_category or cat,
            image_url=img_for_fake,
        )

    # If fake-detector says likely_fake, dampen the priority score so it doesn't
    # jump the queue. Authority still sees it, just not at the top.
    base_score = priority_score(
        sev,
        keyword_hits=len(kw_out),
        media_count=len(req.image_urls),
        image_boost=used_image,
        urgent_flag=urgent_flag,
    )
    if trust and trust["verdict"] == "likely_fake":
        base_score = max(5, int(base_score * 0.35))
    elif trust and trust["verdict"] == "suspicious":
        base_score = max(15, int(base_score * 0.7))
    score = base_score

    summary, summary_version = summarise([text], category=cat, severity=sev, location=req.address)

    parts = [settings.model_version]
    if used_image and not used_gemini_vision:
        parts.append("clip")
    if used_gemini_vision:
        parts.append("gemini-vision")
    if summary_version == "gemini-2.0-flash":
        parts.append("gemini-sum")
    elif summary_version == "claude-haiku-4-5":
        parts.append("claude-sum")
    if sev_judgment:
        parts.append("gemini-sev")
    if trust:
        parts.append("gemini-trust")
    mv = "+".join(parts)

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
        image_verdict=image_verdict,
        trust=trust,
    )
