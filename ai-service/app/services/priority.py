SEV_BUMP = {"low": 1, "medium": 2, "high": 3, "critical": 4}

def priority_score(severity: str, keyword_hits: int = 0, media_count: int = 0, image_boost: bool = False) -> int:
    base = 40
    base += SEV_BUMP.get(severity, 2) * 14
    base += min(keyword_hits, 10) * 2
    base += min(media_count, 3) * 2
    if image_boost:
        base += 4
    return max(0, min(100, int(round(base))))
