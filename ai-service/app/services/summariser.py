"""One-line incident summary.

Uses Anthropic's API when a key is configured, otherwise falls back to a
disciplined template.
"""
from __future__ import annotations
from typing import List, Optional
from ..config import settings
from . import gemini_client


def template_summary(description: str, category: str, severity: str, location: Optional[str] = None) -> str:
    lab = category.capitalize()
    sev = severity.capitalize()
    first = (description or "").split(".")[0].strip()
    if len(first) > 120:
        first = first[:118] + "…"
    loc = f" at {location}" if location else ""
    return f"{lab} · {sev} severity{loc}. {first}." if first else f"{lab} · {sev} severity{loc}."


def llm_summary(reports: List[str], category: Optional[str], severity: Optional[str], location: Optional[str]) -> Optional[str]:
    key = settings.anthropic_key
    if not key:
        return None
    try:
        import httpx
        joined = "\n- ".join(reports[:12])
        prompt = (
            "You write one-line incident briefs for disaster dispatchers.\n"
            "Return ONE sentence, 18 words max, no preamble.\n"
            f"Category: {category or 'unknown'}. Severity: {severity or 'unknown'}. "
            f"Location: {location or 'unknown'}.\n"
            f"Reports:\n- {joined}\n"
        )
        r = httpx.post(
            "https://api.anthropic.com/v1/messages",
            headers={
                "x-api-key": key,
                "anthropic-version": "2023-06-01",
                "content-type": "application/json",
            },
            json={
                "model": settings.anthropic_model,
                "max_tokens": 120,
                "messages": [{"role": "user", "content": prompt}],
            },
            timeout=12,
        )
        if r.status_code != 200:
            return None
        body = r.json()
        text = body.get("content", [{}])[0].get("text", "").strip()
        return text or None
    except Exception as e:
        print(f"[summariser] llm failed: {e}")
        return None


def gemini_summary(reports: List[str], category: Optional[str], severity: Optional[str], location: Optional[str]) -> Optional[str]:
    if not gemini_client.available():
        return None
    joined = "\n- ".join(reports[:12])
    prompt = (
        "You write one-line incident briefs for disaster dispatchers. "
        "Return ONE sentence, 18 words max, no preamble, no quotes.\n"
        f"Category: {category or 'unknown'}. Severity: {severity or 'unknown'}. "
        f"Location: {location or 'unknown'}.\n"
        f"Reports:\n- {joined}"
    )
    return gemini_client.generate_text(prompt, max_tokens=80, temperature=0.3)


def summarise(reports: List[str], category: Optional[str] = None, severity: Optional[str] = None, location: Optional[str] = None) -> tuple[str, str]:
    """Returns (summary, model_version). Preference: Gemini → Claude → template."""
    text = gemini_summary(reports, category, severity, location)
    if text:
        return text, "gemini-2.0-flash"
    text = llm_summary(reports, category, severity, location)
    if text:
        return text, "claude-haiku-4-5"
    first = reports[0] if reports else ""
    return template_summary(first, category or "other", severity or "medium", location), "template-v1"
