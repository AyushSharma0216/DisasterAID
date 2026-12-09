from typing import List, Optional
from pydantic import BaseModel, Field

class AnalyzeRequest(BaseModel):
    description: str = ""
    hinted_category: Optional[str] = None
    hinted_severity: Optional[str] = ""
    image_urls: List[str] = Field(default_factory=list)
    address: Optional[str] = None     # human-readable address for the summary

class TrustVerdict(BaseModel):
    verdict: str                      # "genuine" | "suspicious" | "likely_fake"
    confidence: float
    reasons: List[str]


class AnalyzeResponse(BaseModel):
    category: str
    category_confidence: float
    severity: str
    severity_confidence: float
    summary: str
    keywords: List[str]
    priority_score: int
    model_version: str
    used_image: bool
    image_verdict: Optional[str] = None       # Gemini's description of the photo
    trust: Optional[TrustVerdict] = None      # Fake-report detection verdict

class SimilarityCandidate(BaseModel):
    ref: str
    description: str = ""
    category: Optional[str] = None
    coords: Optional[List[float]] = None  # [lng, lat]

class SimilarityRequest(BaseModel):
    description: str
    category: Optional[str] = None
    coords: Optional[List[float]] = None  # [lng, lat] of the query
    candidates: List[SimilarityCandidate]

class SimilarityHit(BaseModel):
    ref: str
    score: float             # 0..1 cosine
    distance_m: Optional[float] = None
    is_duplicate: bool

class SimilarityResponse(BaseModel):
    hits: List[SimilarityHit]
    model_version: str

class SummariseRequest(BaseModel):
    reports: List[str]       # free-text descriptions grouped under one incident
    category: Optional[str] = None
    severity: Optional[str] = None
    location: Optional[str] = None

class SummariseResponse(BaseModel):
    summary: str
    model_version: str
