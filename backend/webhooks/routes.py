"""
Webhook Ingestion Routes for CodeAtlas.
Secured with HMAC-SHA256 signature verification and replay attack defenses.
"""

from fastapi import APIRouter, Depends, Request, Response, HTTPException
import json
from core.webhook_security import verify_github_webhook, verify_timestamped_webhook
from auth.dependencies import log_audit_event
from core.rate_limit import get_client_ip
from core.logger import logger

router = APIRouter(prefix="/webhooks", tags=["Webhooks"])


@router.post("/github")
async def github_webhook_endpoint(
    request: Request,
    raw_body: bytes = Depends(verify_github_webhook),
):
    """
    Ingest GitHub repository webhook events (push, pull_request, ping).
    Protected by HMAC-SHA256 X-Hub-Signature-256 verification over raw request body.
    """
    try:
        payload = json.loads(raw_body.decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON payload")

    event_type = request.headers.get("X-GitHub-Event", "ping")
    client_ip = get_client_ip(request)

    log_audit_event(
        "GitHub-Webhook",
        "webhook_received",
        {
            "event": event_type,
            "repository": payload.get("repository", {}).get("full_name"),
        },
        ip_address=client_ip,
    )

    return {
        "status": "accepted",
        "event": event_type,
        "message": "Webhook verified and processed successfully",
    }


@router.post("/generic")
async def generic_webhook_endpoint(
    request: Request,
    raw_body: bytes = Depends(verify_timestamped_webhook),
):
    """
    Ingest external callbacks (CI/CD, billing, integrations).
    Protected by timestamped HMAC-SHA256 signature for replay prevention.
    """
    try:
        payload = json.loads(raw_body.decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON payload")

    client_ip = get_client_ip(request)
    log_audit_event(
        "Generic-Webhook",
        "webhook_received",
        {"keys": list(payload.keys())},
        ip_address=client_ip,
    )

    return {
        "status": "accepted",
        "message": "Timestamped webhook verified successfully",
    }
