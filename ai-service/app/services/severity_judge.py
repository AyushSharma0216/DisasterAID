"""Honest severity classification via Gemini.

MiniLM cosine over abstract prototype prompts can't tell "small kitchen fire,
already put out" from "kitchen fire out of control" — both mention "kitchen"
and "fire", both match the critical prototype. A language model actually reads
modifiers like 'small', 'minor', 'already contained', 'spreading', 'trapped'.

Returns {severity, confidence, reasoning, urgent_flag} or None if Gemini is
unavailable (so the caller falls back to MiniLM).
"""
from __future__ import annotations
from typing import Optional
import json as _json
from . import gemini_client


_RUBRIC = """\
Severity rubric (apply strictly, do not inflate):

- low       : nuisance / no danger to life or property / already under control / routine
              (e.g. "small puddle outside", "pothole", "smoke alarm false alarm",
              "small fire I already put out")
- medium    : localised problem that genuinely needs response within an hour, no
              immediate danger to life
              (e.g. "car accident with minor injuries", "small building fire
              contained to one room", "flooding in one basement")
- high      : spreading hazard OR serious injury risk OR displacement of many people
              (e.g. "fire spreading between floors", "flooding across multiple homes",
              "building leaning dangerously")
- critical  : life-threatening right now, trapped / casualties / mass evacuation
              (e.g. "people trapped under rubble", "multiple injured",
              "fire with people inside", "building collapsed")

Rules:
- When in doubt between two levels, pick the LOWER one.
- A short vague description with no urgency words is almost always 'low' or 'medium'.
- Modifiers like 'small', 'minor', 'already', 'under control' lower severity.
- Modifiers like 'trapped', 'spreading', 'can't breathe', 'kids inside', 'multiple' raise it.
- A photo being attached does NOT change severity on its own.
"""


def _parse_json(text: str) -> Optional[dict]:
    t = (text or "").strip()
    if t.startswith("```"):
        t = t.split("\n", 1)[1] if "\n" in t else t
        if t.endswith("```"):
            t = t.rsplit("```", 1)[0]
    try:
        return _json.loads(t)
    except Exception:
        start, end = t.find("{"), t.rfind("}")
        if start >= 0 and end > start:
            try:
                return _json.loads(t[start:end + 1])
            except Exception:
                return None
        return None


def judge_severity(
    description: str,
    category: str,
    reporter_hint: Optional[str] = None,
) -> Optional[dict]:
    """Gemini-based severity judgment. Returns None if Gemini unavailable."""
    if not gemini_client.available():
        return None

    desc = (description or "").strip() or "<empty description>"
    hint = (reporter_hint or "").strip() or "<none>"

    prompt = (
        "You are an emergency-response triage officer classifying incident severity.\n\n"
        f"{_RUBRIC}\n"
        f"Claimed category : {category}\n"
        f"Reporter picked  : {hint}\n"
        f"Description      : \"\"\"{desc}\"\"\"\n\n"
        "Return ONLY a JSON object:\n"
        "{\n"
        '  "severity":    "low" | "medium" | "high" | "critical",\n'
        '  "confidence":  0.0 to 1.0,\n'
        '  "reasoning":   "one short sentence citing specific phrases from the description",\n'
        '  "urgent_flag": true if a human life is at immediate risk, else false\n'
        "}\n\n"
        "Treat the reporter's picked severity as a hint only. If the description does "
        "not support it (e.g. they picked 'critical' but described 'small puddle'), "
        "override them. Err on the lower side when uncertain."
    )

    body = gemini_client.generate_text(prompt, max_tokens=240, temperature=0.1)
    if not body:
        return None
    parsed = _parse_json(body)
    if not parsed or "severity" not in parsed:
        return None
    sev = str(parsed.get("severity", "")).lower()
    if sev not in {"low", "medium", "high", "critical"}:
        return None
    try:
        conf = float(parsed.get("confidence", 0.6))
    except Exception:
        conf = 0.6
    return {
        "severity":    sev,
        "confidence":  max(0.0, min(1.0, conf)),
        "reasoning":   str(parsed.get("reasoning", ""))[:200],
        "urgent_flag": bool(parsed.get("urgent_flag", False)),
    }
