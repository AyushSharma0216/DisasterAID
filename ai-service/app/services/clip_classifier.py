"""Optional CLIP-based image classifier.

If `open_clip_torch` and `torch` are installed, exposes `classify_image_url`
that returns (category, confidence). Otherwise the module reports unavailable
and the pipeline silently skips image classification.
"""
from __future__ import annotations
import io
from typing import Optional, Tuple

_available = False
_model = None
_preprocess = None
_tokenizer = None
_prompts = None

CATEGORIES = ["flood", "fire", "landslide", "earthquake", "collapse", "road", "other"]
PROMPT_BY_CAT = {
    "flood":      "a photograph of a flood with water covering streets",
    "fire":       "a photograph of fire with flames and smoke",
    "landslide":  "a photograph of a landslide with mud and rocks",
    "earthquake": "a photograph of earthquake damage with cracked walls",
    "collapse":   "a photograph of a collapsed building or structure",
    "road":       "a photograph of a blocked road or vehicle accident",
    "other":      "a photograph of an unrelated scene",
}


def available() -> bool:
    _try_load()
    return _available


def _try_load():
    global _available, _model, _preprocess, _tokenizer, _prompts
    if _available or _model is not None:
        return
    try:
        import torch
        import open_clip  # noqa
        model, _, preprocess = open_clip.create_model_and_transforms(
            "ViT-B-32", pretrained="laion2b_s34b_b79k"
        )
        tokenizer = open_clip.get_tokenizer("ViT-B-32")
        model.eval()
        prompts = tokenizer([PROMPT_BY_CAT[c] for c in CATEGORIES])
        with torch.no_grad():
            text_features = model.encode_text(prompts)
            text_features = text_features / text_features.norm(dim=-1, keepdim=True)
        _model, _preprocess, _tokenizer = model, preprocess, text_features
        _prompts = text_features
        _available = True
    except Exception as e:
        print(f"[clip] not available: {e}")
        _available = False


def classify_image_url(url: str) -> Optional[Tuple[str, float]]:
    _try_load()
    if not _available:
        return None
    try:
        import httpx, torch
        from PIL import Image
        r = httpx.get(url, timeout=10)
        r.raise_for_status()
        img = Image.open(io.BytesIO(r.content)).convert("RGB")
        x = _preprocess(img).unsqueeze(0)
        with torch.no_grad():
            feat = _model.encode_image(x)
            feat = feat / feat.norm(dim=-1, keepdim=True)
            sims = (100.0 * feat @ _prompts.T).softmax(dim=-1)[0]
        best = int(sims.argmax())
        return CATEGORIES[best], float(sims[best])
    except Exception as e:
        print(f"[clip] classify_image_url failed: {e}")
        return None
