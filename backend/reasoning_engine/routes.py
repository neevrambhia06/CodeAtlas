import io
import time
import hmac
import hashlib
import os
from typing import Optional, Dict, Any
from fastapi import APIRouter, HTTPException, Depends, Request, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from database.connection import get_db
from database.models import AnalysisJob
from core.rate_limit import rate_limit
from auth.dependencies import get_current_user, verify_org_access
from core.sanitizer import (
    escape_html_text,
    sanitize_markdown_text,
    sanitize_csv_cell,
    sanitize_code_snippet,
    sanitize_data_structure,
)

router = APIRouter()


def _get_report_signing_secret() -> str:
    secret = os.getenv("REPORT_SIGNING_SECRET") or os.getenv("JWT_SECRET")
    if not secret:
        raise RuntimeError(
            "JWT_SECRET or REPORT_SIGNING_SECRET is required for report signatures."
        )
    return secret


class ReportExportRequest(BaseModel):
    job_id: str
    format: str = "markdown"  # "markdown", "html", "csv", "json"


def _generate_report_signature(
    job_id: str, org_id: str, fmt: str, expires_at: int
) -> str:
    """Generate tamper-proof HMAC signature for short-lived download URLs."""
    message = f"{job_id}:{org_id}:{fmt}:{expires_at}".encode("utf-8")
    secret = _get_report_signing_secret()
    return hmac.new(secret.encode("utf-8"), message, hashlib.sha256).hexdigest()


def _verify_report_signature(
    job_id: str, org_id: str, fmt: str, expires_at: int, signature: str
) -> bool:
    """Verify HMAC signature and check expiration timestamp."""
    if time.time() > expires_at:
        return False
    expected = _generate_report_signature(job_id, org_id, fmt, expires_at)
    return hmac.compare_digest(expected, signature)


def _build_markdown_report(job: AnalysisJob) -> str:
    """Construct sanitized Markdown report document."""
    findings = job.findings or {}
    project_name = sanitize_markdown_text(job.project_name or "Unknown Project")
    repo_id = sanitize_markdown_text(job.repo_id or "")
    job_id = sanitize_markdown_text(job.job_id)

    lines = [
        f"# CodeAtlas Executive Architecture Report: {project_name}",
        "",
        f"- **Repository ID:** `{repo_id}`",
        f"- **Analysis Job ID:** `{job_id}`",
        f"- **Status:** {sanitize_markdown_text(job.status)}",
        f"- **Generated At:** {job.created_at.isoformat() if job.created_at else 'N/A'}",
        "",
        "---",
        "",
        "## Inferred Domains",
        "",
    ]

    domains = findings.get("domains", [])
    if domains:
        for d in domains:
            name = sanitize_markdown_text(
                d.get("name") or d.get("category") or "Unknown Domain"
            )
            conf = d.get("confidence_score") or d.get("confidence") or "N/A"
            summary = sanitize_markdown_text(
                d.get("reasoning_summary") or d.get("description") or ""
            )
            lines.append(f"### {name} (Confidence: {conf})")
            lines.append(f"{summary}\n")
    else:
        lines.append("_No domain models inferred._\n")

    lines.append("## Detected Capabilities\n")
    capabilities = findings.get("capabilities", [])
    if capabilities:
        for c in capabilities:
            name = sanitize_markdown_text(
                c.get("name") or c.get("category") or "Unknown"
            )
            conf = c.get("confidence_score") or c.get("confidence") or "N/A"
            status = sanitize_markdown_text(
                c.get("implementationStatus") or c.get("status") or ""
            )
            summary = sanitize_markdown_text(
                c.get("reasoning_summary") or c.get("description") or ""
            )
            lines.append(f"### {name} [{status}] (Confidence: {conf})")
            lines.append(f"{summary}\n")
            evidences = c.get("evidence", [])
            if evidences:
                lines.append("**Evidence Traces:**")
                for ev in evidences:
                    ref = sanitize_markdown_text(ev.get("reference", ""))
                    stype = sanitize_markdown_text(ev.get("source_type", "FILE"))
                    desc = sanitize_markdown_text(ev.get("snippet_or_description", ""))
                    lines.append(f"- `[{stype}]` `{ref}`: {desc}")
                lines.append("")
    else:
        lines.append("_No capabilities detected._\n")

    lines.append("## User Journeys\n")
    journeys = findings.get("journeys", [])
    if journeys:
        for j in journeys:
            name = sanitize_markdown_text(j.get("name") or j.get("label") or "Journey")
            summary = sanitize_markdown_text(
                j.get("description") or j.get("reasoning_summary") or ""
            )
            lines.append(f"### {name}")
            lines.append(f"{summary}\n")
    else:
        lines.append("_No user journeys mapped._\n")

    lines.append("## Critical Logic Gaps & Risks\n")
    gaps = findings.get("gaps", [])
    if gaps:
        for g in gaps:
            title = sanitize_markdown_text(
                g.get("title") or g.get("category") or "Logic Gap"
            )
            sev = sanitize_markdown_text(
                g.get("severity") or g.get("status") or "Medium"
            )
            impact = sanitize_markdown_text(
                g.get("impact") or g.get("reasoning_summary") or ""
            )
            lines.append(f"### ⚠ {title} (Severity: {sev})")
            lines.append(f"{impact}\n")
    else:
        lines.append("_No critical logic gaps identified._\n")

    return "\n".join(lines)


def _build_html_report(job: AnalysisJob) -> str:
    """Construct safe HTML report with strict inline CSS and zero script execution."""
    findings = job.findings or {}
    project_name = escape_html_text(job.project_name or "Unknown Project")
    repo_id = escape_html_text(job.repo_id or "")
    job_id = escape_html_text(job.job_id)
    status = escape_html_text(job.status or "")

    html_parts = [
        "<!DOCTYPE html>",
        "<html lang='en'>",
        "<head>",
        "  <meta charset='utf-8'>",
        "  <meta http-equiv='Content-Security-Policy' content=\"default-src 'none'; style-src 'unsafe-inline';\">",
        "  <meta name='viewport' content='width=device-width, initial-scale=1.0'>",
        f"  <title>CodeAtlas Report - {project_name}</title>",
        "  <style>",
        "    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; line-height: 1.6; color: #1e293b; max-width: 900px; margin: 40px auto; padding: 0 20px; background: #f8fafc; }",
        "    .card { background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px; margin-bottom: 24px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }",
        "    h1 { color: #0f172a; margin-top: 0; }",
        "    h2 { color: #1e293b; border-bottom: 2px solid #e2e8f0; padding-bottom: 8px; margin-top: 32px; }",
        "    h3 { color: #334155; margin-bottom: 8px; }",
        "    .badge { display: inline-block; padding: 4px 10px; font-size: 12px; font-weight: 700; border-radius: 9999px; background: #e0f2fe; color: #0369a1; }",
        "    .evidence { background: #f1f5f9; border-left: 4px solid #3b82f6; padding: 10px 14px; margin: 8px 0; font-size: 13px; font-family: monospace; }",
        "    .gap { background: #fef2f2; border-left: 4px solid #ef4444; padding: 12px 16px; margin: 12px 0; border-radius: 4px; }",
        "  </style>",
        "</head>",
        "<body>",
        f"  <div class='card'>",
        f"    <h1>CodeAtlas Architecture Report</h1>",
        f"    <p><strong>Project:</strong> {project_name}</p>",
        f"    <p><strong>Repository ID:</strong> <code>{repo_id}</code> | <strong>Job ID:</strong> <code>{job_id}</code></p>",
        f"    <p><span class='badge'>{status}</span></p>",
        f"  </div>",
        "  <div class='card'>",
        "    <h2>Capabilities & Components</h2>",
    ]

    capabilities = findings.get("capabilities", [])
    if capabilities:
        for c in capabilities:
            cname = escape_html_text(c.get("name") or c.get("category") or "Unknown")
            cstat = escape_html_text(
                c.get("implementationStatus") or c.get("status") or ""
            )
            cdesc = escape_html_text(
                c.get("reasoning_summary") or c.get("description") or ""
            )
            html_parts.append(
                f"    <h3>{cname} <span class='badge'>{cstat}</span></h3>"
            )
            html_parts.append(f"    <p>{cdesc}</p>")
            for ev in c.get("evidence", []):
                ref = escape_html_text(ev.get("reference", ""))
                stype = escape_html_text(ev.get("source_type", ""))
                desc = escape_html_text(ev.get("snippet_or_description", ""))
                html_parts.append(
                    f"    <div class='evidence'>[{stype}] {ref} - {desc}</div>"
                )
    else:
        html_parts.append("    <p><em>No capabilities recorded.</em></p>")

    html_parts.append("    <h2>Logic Gaps & Architectural Vulnerabilities</h2>")
    gaps = findings.get("gaps", [])
    if gaps:
        for g in gaps:
            gtitle = escape_html_text(
                g.get("title") or g.get("category") or "Logic Gap"
            )
            gsev = escape_html_text(g.get("severity") or g.get("status") or "Warning")
            gimpact = escape_html_text(
                g.get("impact") or g.get("reasoning_summary") or ""
            )
            html_parts.append(f"    <div class='gap'>")
            html_parts.append(f"      <h3>⚠ {gtitle} (Severity: {gsev})</h3>")
            html_parts.append(f"      <p>{gimpact}</p>")
            html_parts.append(f"    </div>")
    else:
        html_parts.append("    <p><em>No logic gaps recorded.</em></p>")

    html_parts.append("  </div>")
    html_parts.append("</body>")
    html_parts.append("</html>")
    return "\n".join(html_parts)


def _build_csv_report(job: AnalysisJob) -> str:
    """Construct CSV report with formula injection (CWE-1236) protection."""
    findings = job.findings or {}
    rows = ["Type,Name,Confidence,Status,Details"]

    # Domains
    for d in findings.get("domains", []):
        t = sanitize_csv_cell("Domain")
        name = sanitize_csv_cell(d.get("name") or d.get("category") or "Unknown")
        conf = sanitize_csv_cell(d.get("confidence_score") or d.get("confidence") or "")
        stat = sanitize_csv_cell(d.get("status", "Confirmed"))
        details = sanitize_csv_cell(
            d.get("reasoning_summary") or d.get("description") or ""
        )
        rows.append(f'"{t}","{name}","{conf}","{stat}","{details}"')

    # Capabilities
    for c in findings.get("capabilities", []):
        t = sanitize_csv_cell("Capability")
        name = sanitize_csv_cell(c.get("name") or c.get("category") or "Unknown")
        conf = sanitize_csv_cell(c.get("confidence_score") or c.get("confidence") or "")
        stat = sanitize_csv_cell(c.get("implementationStatus") or c.get("status") or "")
        details = sanitize_csv_cell(
            c.get("reasoning_summary") or c.get("description") or ""
        )
        rows.append(f'"{t}","{name}","{conf}","{stat}","{details}"')

        for ev in c.get("evidence", []):
            et = sanitize_csv_cell("Evidence")
            ename = sanitize_csv_cell(ev.get("reference") or "")
            econf = sanitize_csv_cell(ev.get("source_type") or "FILE")
            estat = sanitize_csv_cell("Referenced")
            edetails = sanitize_csv_cell(ev.get("snippet_or_description") or "")
            rows.append(f'"{et}","{ename}","{econf}","{estat}","{edetails}"')

    # Journeys
    for j in findings.get("journeys", []):
        t = sanitize_csv_cell("Journey")
        name = sanitize_csv_cell(j.get("name") or j.get("label") or "Journey")
        conf = sanitize_csv_cell("")
        stat = sanitize_csv_cell("Mapped")
        details = sanitize_csv_cell(
            j.get("description") or j.get("reasoning_summary") or ""
        )
        rows.append(f'"{t}","{name}","{conf}","{stat}","{details}"')

    # Logic Gaps
    for g in findings.get("gaps", []):
        t = sanitize_csv_cell("LogicGap")
        name = sanitize_csv_cell(g.get("title") or g.get("category") or "Logic Gap")
        conf = sanitize_csv_cell(g.get("severity") or "")
        stat = sanitize_csv_cell(g.get("status", "Detected"))
        details = sanitize_csv_cell(g.get("impact") or g.get("reasoning_summary") or "")
        rows.append(f'"{t}","{name}","{conf}","{stat}","{details}"')

    return "\n".join(rows)


def _stream_report(content: str, filename: str, media_type: str) -> StreamingResponse:
    """Return an authenticated StreamingResponse with strict security headers."""
    headers = {
        "Content-Disposition": f'attachment; filename="{filename}"',
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        "Pragma": "no-cache",
        "Expires": "0",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    }
    return StreamingResponse(
        io.BytesIO(content.encode("utf-8")),
        media_type=media_type,
        headers=headers,
    )


# ---------------------------------------------------------------------------
# API Routes
# ---------------------------------------------------------------------------


@router.get(
    "/analysis/{job_id}",
    dependencies=[Depends(rate_limit(limit=60, window_seconds=60))],
)
def get_analysis(
    request: Request,
    job_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Fetch analysis job summary with strict tenant organization verification."""
    job = db.query(AnalysisJob).filter(AnalysisJob.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    verify_org_access(getattr(job, "organization_id", "org-default"), current_user)

    clean_findings = sanitize_data_structure(job.findings or {})
    return {
        "job_id": job.job_id,
        "repo_id": job.repo_id,
        "project_name": job.project_name,
        "status": job.status,
        "error": job.error,
        "organization_id": getattr(job, "organization_id", "org-default"),
        "created_at": job.created_at.isoformat() if job.created_at else None,
        "completed_at": job.completed_at.isoformat() if job.completed_at else None,
        "findings": clean_findings,
        "graph_preview": job.graph_preview or {},
    }


@router.get(
    "/capabilities/{job_id}",
    dependencies=[Depends(rate_limit(limit=60, window_seconds=60))],
)
def get_capabilities(
    request: Request,
    job_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Fetch capability findings for a job with tenant organization verification."""
    job = db.query(AnalysisJob).filter(AnalysisJob.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    verify_org_access(getattr(job, "organization_id", "org-default"), current_user)

    findings = sanitize_data_structure(job.findings or {})
    return {
        "job_id": job_id,
        "organization_id": getattr(job, "organization_id", "org-default"),
        "capabilities": findings.get("capabilities", []),
    }


@router.get(
    "/journeys/{job_id}",
    dependencies=[Depends(rate_limit(limit=60, window_seconds=60))],
)
def get_journeys(
    request: Request,
    job_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Fetch user journey findings for a job with tenant organization verification."""
    job = db.query(AnalysisJob).filter(AnalysisJob.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    verify_org_access(getattr(job, "organization_id", "org-default"), current_user)

    findings = sanitize_data_structure(job.findings or {})
    return {
        "job_id": job_id,
        "organization_id": getattr(job, "organization_id", "org-default"),
        "journeys": findings.get("journeys", []),
    }


@router.get(
    "/logic-gaps/{job_id}",
    dependencies=[Depends(rate_limit(limit=60, window_seconds=60))],
)
def get_logic_gaps(
    request: Request,
    job_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Fetch logic gap detections for a job with tenant organization verification."""
    job = db.query(AnalysisJob).filter(AnalysisJob.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    verify_org_access(getattr(job, "organization_id", "org-default"), current_user)

    findings = sanitize_data_structure(job.findings or {})
    return {
        "job_id": job_id,
        "organization_id": getattr(job, "organization_id", "org-default"),
        "logic_gaps": findings.get("gaps", []),
    }


@router.get(
    "/reports/{job_id}",
    dependencies=[Depends(rate_limit(limit=60, window_seconds=60))],
)
def get_report(
    request: Request,
    job_id: str,
    format: Optional[str] = Query(
        "json", description="Export format: json, markdown, html, csv"
    ),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Fetch architecture report or stream formatted export.
    Protected by tenant isolation and secure streaming response headers.
    """
    job = db.query(AnalysisJob).filter(AnalysisJob.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    verify_org_access(getattr(job, "organization_id", "org-default"), current_user)

    fmt = (format or "json").lower().strip()
    prefix = job.job_id[:8]

    if fmt == "markdown":
        md = _build_markdown_report(job)
        return _stream_report(
            md, f"codeatlas_report_{prefix}.md", "text/markdown; charset=utf-8"
        )
    elif fmt == "html":
        doc = _build_html_report(job)
        return _stream_report(
            doc, f"codeatlas_report_{prefix}.html", "text/html; charset=utf-8"
        )
    elif fmt == "csv":
        csv_data = _build_csv_report(job)
        return _stream_report(
            csv_data, f"codeatlas_report_{prefix}.csv", "text/csv; charset=utf-8"
        )

    # Default: Sanitized JSON payload
    findings = sanitize_data_structure(job.findings or {})
    return {
        "job_id": job.job_id,
        "repo_id": job.repo_id,
        "project_name": job.project_name,
        "status": job.status,
        "organization_id": getattr(job, "organization_id", "org-default"),
        "created_at": job.created_at.isoformat() if job.created_at else None,
        "completed_at": job.completed_at.isoformat() if job.completed_at else None,
        "report": {
            "domains": findings.get("domains", []),
            "architecture": findings.get("architecture", []),
            "capabilities": findings.get("capabilities", []),
            "journeys": findings.get("journeys", []),
            "logic_gaps": findings.get("gaps", []),
        },
        "graph_preview": job.graph_preview or {},
    }


@router.post(
    "/reports/export",
    dependencies=[Depends(rate_limit(limit=10, window_seconds=60))],
)
def export_report(
    request: Request,
    payload: ReportExportRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Export an executive architecture report in Markdown, HTML, or CSV.
    Guarantees authenticated streaming delivery with no-store caching headers.
    """
    job = db.query(AnalysisJob).filter(AnalysisJob.job_id == payload.job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    verify_org_access(getattr(job, "organization_id", "org-default"), current_user)

    fmt = payload.format.lower().strip()
    prefix = job.job_id[:8]

    if fmt == "markdown":
        md = _build_markdown_report(job)
        return _stream_report(
            md, f"codeatlas_report_{prefix}.md", "text/markdown; charset=utf-8"
        )
    elif fmt == "html":
        doc = _build_html_report(job)
        return _stream_report(
            doc, f"codeatlas_report_{prefix}.html", "text/html; charset=utf-8"
        )
    elif fmt == "csv":
        csv_data = _build_csv_report(job)
        return _stream_report(
            csv_data, f"codeatlas_report_{prefix}.csv", "text/csv; charset=utf-8"
        )
    elif fmt == "json":
        clean_findings = sanitize_data_structure(job.findings or {})
        import json

        json_content = json.dumps(clean_findings, indent=2)
        return _stream_report(
            json_content,
            f"codeatlas_report_{prefix}.json",
            "application/json; charset=utf-8",
        )
    else:
        raise HTTPException(
            status_code=400, detail=f"Unsupported export format: {payload.format}"
        )


@router.get(
    "/reports/{job_id}/signed-url",
    dependencies=[Depends(rate_limit(limit=30, window_seconds=60))],
)
def generate_signed_report_url(
    request: Request,
    job_id: str,
    format: Optional[str] = Query(
        "markdown", description="Report format: markdown, html, csv"
    ),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Generate a short-lived (5 minute) signed download URL scoped to the tenant organization.
    Ensures reports are never served from public, unauthenticated URLs.
    """
    job = db.query(AnalysisJob).filter(AnalysisJob.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    org_id = getattr(job, "organization_id", "org-default")
    verify_org_access(org_id, current_user)

    fmt = (format or "markdown").lower().strip()
    expires_at = int(time.time()) + 300  # 5 minutes
    signature = _generate_report_signature(job_id, org_id, fmt, expires_at)

    download_url = f"/reports/{job_id}/download?signature={signature}&expires={expires_at}&format={fmt}"
    return {
        "job_id": job_id,
        "format": fmt,
        "expires_in_seconds": 300,
        "download_url": download_url,
    }


@router.get(
    "/reports/{job_id}/download",
    dependencies=[Depends(rate_limit(limit=60, window_seconds=60))],
)
def download_signed_report(
    request: Request,
    job_id: str,
    signature: str = Query(..., description="Cryptographic HMAC signature"),
    expires: int = Query(..., description="Unix expiration timestamp"),
    format: str = Query("markdown", description="Report format"),
    db: Session = Depends(get_db),
):
    """
    Download report using short-lived cryptographic signed URL.
    Verifies signature and expiration without exposing public bucket or directory links.
    """
    job = db.query(AnalysisJob).filter(AnalysisJob.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    org_id = getattr(job, "organization_id", "org-default")
    fmt = format.lower().strip()

    if not _verify_report_signature(job_id, org_id, fmt, expires, signature):
        raise HTTPException(
            status_code=401, detail="Invalid, tampered, or expired download signature"
        )

    prefix = job.job_id[:8]
    if fmt == "markdown":
        md = _build_markdown_report(job)
        return _stream_report(
            md, f"codeatlas_report_{prefix}.md", "text/markdown; charset=utf-8"
        )
    elif fmt == "html":
        doc = _build_html_report(job)
        return _stream_report(
            doc, f"codeatlas_report_{prefix}.html", "text/html; charset=utf-8"
        )
    elif fmt == "csv":
        csv_data = _build_csv_report(job)
        return _stream_report(
            csv_data, f"codeatlas_report_{prefix}.csv", "text/csv; charset=utf-8"
        )
    else:
        raise HTTPException(status_code=400, detail="Invalid report format")
