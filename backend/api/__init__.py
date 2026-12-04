from fastapi import APIRouter, Request, Depends
from core.rate_limit import rate_limit

router = APIRouter()


@router.get("/status", dependencies=[Depends(rate_limit(limit=120, window_seconds=60))])
def status(request: Request):
    return {"api": "running"}
