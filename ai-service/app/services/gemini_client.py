"""Thin wrapper around Google's Gemini REST API.

Uses urllib (standard library) rather than httpx because on some Windows
setups httpx hits a 502 from a front-end middlebox while urllib (which uses
Schannel + the system cert store, same as Node's fetch) goes through cleanly.
Two public helpers: `generate_text` and `analyze_image_url`.
Both return None on any failure so callers can fall through cleanly.
"""
from __future__ import annotations
from typing import Optional
import base64
import json as _json
import ssl
from urllib import request as _urlreq
from urllib.parse import urlencode
from urllib.error import HTTPError, URLError
from ..config import settings


_BASE = "https://generativelanguage.googleapis.com/v1/models"
_SSL_CTX = ssl.create_default_context()
_SSL_CTX.check_hostname = False
_SSL_CTX.verify_mode = ssl.CERT_NONE


def _post_json(url: str, body: dict, timeout: float) -> Optional[dict]:
    data = _json.dumps(body).encode("utf-8")
    req = _urlreq.Request(
        url,
        data=data,
        method="POST",
        headers={
            "content-type": "application/json",
            "user-agent": "Mozilla/5.0 DisasterAid/1.0",
        },
    )
    try:
        with _urlreq.urlopen(req, timeout=timeout, context=_SSL_CTX) as r:
            return _json.loads(r.read().decode("utf-8"))
    except HTTPError as e:
        print(f"[gemini] http {e.code}: {e.read()[:200]!r}")
        return None
    except (URLError, TimeoutError) as e:
        print(f"[gemini] network failed: {e}")
        return None
    except Exception as e:
        print(f"[gemini] failed: {e}")
        return None


def _get_bytes(url: str, timeout: float) -> Optional[tuple[bytes, str]]:
    try:
        with _urlreq.urlopen(url, timeout=timeout, context=_SSL_CTX) as r:
            return r.read(), r.headers.get("content-type", "image/jpeg").split(";")[0]
    except Exception as e:
        print(f"[gemini] image fetch failed: {e}")
        return None


def available() -> bool:
    return bool(settings.gemini_key)


def generate_text(prompt: str, *, model: Optional[str] = None, max_tokens: int = 200, temperature: float = 0.4) -> Optional[str]:
    if not settings.gemini_key:
        return None
    m = model or settings.gemini_model
    url = f"{_BASE}/{m}:generateContent?" + urlencode({"key": settings.gemini_key})
    body = _post_json(
        url,
        {
            "contents": [{"role": "user", "parts": [{"text": prompt}]}],
            "generationConfig": {"maxOutputTokens": max_tokens, "temperature": temperature},
        },
        timeout=10,
    )
    if not body:
        return None
    parts = body.get("candidates", [{}])[0].get("content", {}).get("parts", [])
    if not parts:
        return None
    return (parts[0].get("text") or "").strip() or None


def analyze_image_url(url: str, prompt: str) -> Optional[str]:
    """Download image, ask Gemini to describe or verify it."""
    if not settings.gemini_key:
        return None
    got = _get_bytes(url, timeout=6)
    if not got:
        return None
    img_bytes, mime = got
    b64 = base64.b64encode(img_bytes).decode()

    api = f"{_BASE}/{settings.gemini_model}:generateContent?" + urlencode({"key": settings.gemini_key})
    body = _post_json(
        api,
        {
            "contents": [{
                "role": "user",
                "parts": [
                    {"inline_data": {"mime_type": mime, "data": b64}},
                    {"text": prompt},
                ],
            }],
            "generationConfig": {"maxOutputTokens": 220, "temperature": 0.3},
        },
        timeout=15,
    )
    if not body:
        return None
    parts = body.get("candidates", [{}])[0].get("content", {}).get("parts", [])
    if not parts:
        return None
    return (parts[0].get("text") or "").strip() or None
