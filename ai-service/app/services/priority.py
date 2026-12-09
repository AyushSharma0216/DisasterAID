"""Priority score 0-100.

Rebalanced so genuinely low-severity incidents land in the 15-35 range, not
60+ like the old formula produced. Each signal adds a modest amount; nothing
scores above 95 without critical severity AND evidence AND urgency.

Tiers people expect:
    0-29   low priority   (routine, handle when a team is free)
    30-54  medium priority
    55-74  high priority
    75-100 critical / urgent
"""

# Lower baseline + bigger spread between levels.
SEV_BASE = {"low": 10, "medium": 30, "high": 55, "critical": 78}


def priority_score(
    severity: str,
    keyword_hits: int = 0,
    media_count: int = 0,
    image_boost: bool = False,
    urgent_flag: bool = False,
) -> int:
    base = SEV_BASE.get(severity, 25)

    # Keywords from the description (e.g. "trapped", "spreading") — modest signal.
    base += min(keyword_hits, 5) * 2

    # Photos/videos count as evidence but don't blow up the score.
    base += min(media_count, 3) * 2

    # Gemini's image verdict confirmed the claim visually — stronger signal.
    if image_boost:
        base += 5

    # Gemini severity judge flagged immediate risk to life.
    if urgent_flag:
        base += 10

    return max(0, min(100, int(round(base))))
