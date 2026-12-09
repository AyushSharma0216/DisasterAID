"""Cross-check description, claimed category and attached image to flag
obviously fake or mismatched reports.

Combines three signals into one verdict:
  1. Text coherence   — does the description read as an actual emergency?
  2. Image coherence  — does the photo plausibly match the claim?
  3. Category match   — does the description support the picked category?

Returns {verdict, confidence, reasons[]}.

Verdicts:  "genuine" · "suspicious" · "likely_fake"
"""
from __future__ import annotations
from typing import Optional, List
import base64
import json as _json
from . import gemini_client


def _parse_json_loosely(text: str) -> Optional[dict]:
    """Gemini sometimes wraps JSON in ```json fences. Strip them."""
    t = (text or "").strip()
    if t.startswith("```"):
        # strip opening fence + optional 'json' + trailing fence
        t = t.split("\n", 1)[1] if "\n" in t else t
        if t.endswith("```"):
            t = t.rsplit("```", 1)[0]
    try:
        return _json.loads(t)
    except Exception:
        # Try to find the first {...} block
        start = t.find("{")
        end = t.rfind("}")
        if start >= 0 and end > start:
            try:
                return _json.loads(t[start:end + 1])
            except Exception:
                return None
        return None


def detect_fake(
    description: str,
    claimed_category: str,
    image_url: Optional[str] = None,
    image_bytes_b64: Optional[str] = None,
    image_mime: str = "image/jpeg",
) -> Optional[dict]:
    """Ask Gemini to adjudicate. Returns None if Gemini is unavailable."""
    if not gemini_client.available():
        return None

    prompt = (
        "You are an emergency-report triage filter. A citizen submitted a report. "
        "Decide if it is a genuine emergency or a fake/spam/test submission.\n\n"
        f"Claimed category: {claimed_category}\n"
        f"Description: \"\"\"{(description or '').strip() or '<empty>'}\"\"\"\n"
        "Image: " + ("attached (see first part)" if image_url or image_bytes_b64 else "none") + "\n\n"
        "Return ONLY a JSON object with these exact keys:\n"
        "{\n"
        '  "verdict": "genuine" | "suspicious" | "likely_fake",\n'
        '  "confidence": 0.0 to 1.0,\n'
        '  "reasons": ["short phrase 1", "short phrase 2"]\n'
        "}\n\n"
        "Rules:\n"
        "- likely_fake: description is unrelated/gibberish/joke/off-topic, OR image clearly contradicts the claim "
        "(e.g. category=fire + image shows cartoon characters + description talks about bananas)\n"
        "- suspicious: ONE specific signal looks off but could still be a confused but real reporter\n"
        "- genuine: description plausibly describes the claimed category; image (if present) matches or is uninformative\n"
        "- A short real-sounding description with no image is 'genuine' — short doesn't mean fake.\n"
        "- Panic language ('drowning', 'help asap', 'people might die') in an otherwise coherent emergency is 'genuine' — people in real emergencies panic.\n"
        "\n"
        "REASONS are MANDATORY if verdict is not 'genuine'. Each reason must quote or paraphrase a specific "
        "phrase from the description or describe exactly what is in the image. Examples:\n"
        "- GOOD: 'description mentions bananas, not fire'\n"
        "- GOOD: 'image shows Spider-Man collage, not a fire scene'\n"
        "- BAD: 'unclear', 'could be fake', 'needs review', 'vague'  ← these are useless, never use them\n"
        "\n"
        "If you cannot name a specific problem, the verdict is 'genuine'."
    )

    # Multimodal call if we have an image, else text-only
    if image_bytes_b64:
        body = _call_with_image(prompt, image_bytes_b64, image_mime)
    elif image_url:
        got = gemini_client._get_bytes(image_url, timeout=6)
        if got:
            img_bytes, mime = got
            b64 = base64.b64encode(img_bytes).decode()
            body = _call_with_image(prompt, b64, mime)
        else:
            body = gemini_client.generate_text(prompt, max_tokens=240, temperature=0.1)
    else:
        body = gemini_client.generate_text(prompt, max_tokens=240, temperature=0.1)

    if not body:
        return None
    parsed = _parse_json_loosely(body)
    if not parsed or "verdict" not in parsed:
        return None

    verdict = str(parsed.get("verdict", "")).lower()
    if verdict not in {"genuine", "suspicious", "likely_fake"}:
        return None
    try:
        conf = float(parsed.get("confidence", 0.5))
    except Exception:
        conf = 0.5
    conf = max(0.0, min(1.0, conf))

    reasons = parsed.get("reasons") or []
    if isinstance(reasons, str):
        reasons = [reasons]
    # Drop blanks and keep up to 4 concrete reasons.
    reasons = [str(r).strip()[:160] for r in reasons if str(r).strip()][:4]

    # Honesty guards — if the model flagged something without evidence or
    # with near-zero confidence, treat it as genuine. A "suspicious" tag with
    # no concrete reason is noise and wastes dispatcher attention.
    if verdict != "genuine":
        if not reasons:
            return {"verdict": "genuine", "confidence": conf, "reasons": []}
        if conf < 0.4:
            return {"verdict": "genuine", "confidence": conf, "reasons": []}
        # For 'suspicious' specifically, require at least one reason that
        # actually cites the report content (not generic hedging).
        if verdict == "suspicious":
            generic = {"vague", "unclear", "needs review", "could be real", "unsure"}
            specific = [r for r in reasons if not any(g in r.lower() for g in generic)]
            if not specific:
                return {"verdict": "genuine", "confidence": conf, "reasons": []}
            reasons = specific

    return {"verdict": verdict, "confidence": round(conf, 3), "reasons": reasons}


def _call_with_image(prompt: str, b64: str, mime: str) -> Optional[str]:
    """Internal — multimodal Gemini call that returns the raw text."""
    from ..config import settings
    from urllib.parse import urlencode
    api = (
        f"{gemini_client._BASE}/{settings.gemini_model}:generateContent?"
        + urlencode({"key": settings.gemini_key})
    )
    body = gemini_client._post_json(
        api,
        {
            "contents": [{
                "role": "user",
                "parts": [
                    {"inline_data": {"mime_type": mime, "data": b64}},
                    {"text": prompt},
                ],
            }],
            "generationConfig": {"maxOutputTokens": 240, "temperature": 0.1},
        },
        timeout=15,
    )
    if not body:
        return None
    parts = body.get("candidates", [{}])[0].get("content", {}).get("parts", [])
    if not parts:
        return None
    return (parts[0].get("text") or "").strip() or None
