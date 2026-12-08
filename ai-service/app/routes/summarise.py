from fastapi import APIRouter, Depends, HTTPException, Header
from ..schemas import SummariseRequest, SummariseResponse
from ..config import settings
from ..services.summariser import summarise

router = APIRouter()


def check_api_key(x_api_key: str | None = Header(default=None, alias="X-API-Key")):
    if x_api_key != settings.api_key:
        raise HTTPException(status_code=401, detail="invalid_api_key")


@router.post("/summarise", response_model=SummariseResponse, dependencies=[Depends(check_api_key)])
def summarise_endpoint(req: SummariseRequest):
    summary, version = summarise(req.reports, category=req.category, severity=req.severity, location=req.location)
    return SummariseResponse(summary=summary, model_version=version)
