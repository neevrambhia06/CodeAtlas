"""
Repository ingestion routes — hardened.

Security controls implemented:
  1. ZIP upload: magic-byte validation, UUID-renamed archives, compressed size
     rejection (HTTP 413), Zip-Slip/bomb protection (delegated to storage adapter).
  2. Git clone: strict https-only URL validation, DNS-level SSRF blocking
     (localhost, 127.0.0.1, RFC-1918, cloud metadata 169.254.169.254), shallow
     clone (--depth 1), hooks disabled (core.hooksPath=/dev/null), try/finally
     workspace cleanup.
  3. Secret redaction: code snippets are sanitised before LLM submission or
     evidence storage (applied in the job runner; routes enforce upload
     validation only).
"""

from fastapi import (
    APIRouter,
    Request,
    UploadFile,
    File,
    Form,
    HTTPException,
    BackgroundTasks,
    Depends,
    Query,
)
from typing import Optional
from core.rate_limit import rate_limit, get_client_ip
from workers.job_runner import enqueue_job
from .storage_adapter import (
    LocalStorageAdapter,
    ZipValidationError,
    ZipBombError,
    ZipSlipError,
)
import uuid
import subprocess
import urllib.parse
import socket
import ipaddress
import shutil
import os
from database.connection import get_db
from database.models import Repository, AnalysisJob
from sqlalchemy.orm import Session
from core.logger import logger, job_id_var, repo_id_var
from auth.dependencies import (
    get_current_user,
    require_role,
    verify_org_access,
    log_audit_event,
    ROLE_ADMIN,
    ROLE_ORG_OWNER,
    ROLE_DEVELOPER,
    ROLE_VIEWER,
    WRITE_ROLES,
    OWNER_ROLES,
)

router = APIRouter()

storage = LocalStorageAdapter()

ALLOWED_GIT_HOSTS = {"github.com", "gitlab.com", "bitbucket.org"}

# Allowlisted columns and directions for dynamic SQL query sorting and filtering
ALLOWED_REPO_SORT_COLUMNS = {
    "created_at": Repository.created_at,
    "name": Repository.name,
    "repo_id": Repository.repo_id,
}

ALLOWED_JOB_SORT_COLUMNS = {
    "created_at": AnalysisJob.created_at,
    "project_name": AnalysisJob.project_name,
    "status": AnalysisJob.status,
    "completed_at": AnalysisJob.completed_at,
}

ALLOWED_ORDERS = {"asc", "desc"}

ALLOWED_JOB_STATUSES = {
    "QUEUED",
    "INGESTING",
    "PARSING",
    "REASONING",
    "PERSISTING",
    "COMPLETED",
    "FAILED",
}

# --- Private / reserved IP ranges to block (SSRF protection) ----------------
_BLOCKED_NETWORKS = [
    ipaddress.ip_network("127.0.0.0/8"),        # Loopback
    ipaddress.ip_network("10.0.0.0/8"),          # RFC-1918
    ipaddress.ip_network("172.16.0.0/12"),       # RFC-1918
    ipaddress.ip_network("192.168.0.0/16"),      # RFC-1918
    ipaddress.ip_network("169.254.0.0/16"),      # Link-local / cloud metadata
    ipaddress.ip_network("0.0.0.0/8"),           # "This network"
    ipaddress.ip_network("::1/128"),             # IPv6 loopback
    ipaddress.ip_network("fc00::/7"),            # IPv6 ULA
    ipaddress.ip_network("fe80::/10"),           # IPv6 link-local
]


def _is_private_ip(ip_str: str) -> bool:
    """Return True if *ip_str* resolves to a private/reserved address."""
    try:
        addr = ipaddress.ip_address(ip_str)
    except ValueError:
        return True  # unparseable → reject conservatively
    return any(addr in net for net in _BLOCKED_NETWORKS)


def validate_git_url(url: str) -> str:
    """
    Validate and return a sanitised Git URL.

    Raises ``HTTPException(400)`` on:
      - Non-https scheme
      - Disallowed host
      - Hostname resolving to a private/reserved IP (SSRF)
    """
    url = url.strip()
    try:
        parsed = urllib.parse.urlparse(url)
    except Exception:
        raise HTTPException(status_code=400, detail="Malformed Git URL")

    # --- Scheme check: https only ---
    if parsed.scheme != "https":
        raise HTTPException(
            status_code=400,
            detail="Only https:// Git URLs are accepted",
        )

    hostname = parsed.hostname
    if not hostname:
        raise HTTPException(status_code=400, detail="Git URL has no hostname")

    if hostname not in ALLOWED_GIT_HOSTS:
        raise HTTPException(
            status_code=400,
            detail=f"Git host '{hostname}' is not in the allow-list",
        )

    # --- DNS resolution → SSRF check ---
    try:
        addr_infos = socket.getaddrinfo(hostname, None, socket.AF_UNSPEC, socket.SOCK_STREAM)
    except socket.gaierror:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot resolve hostname: {hostname}",
        )

    for family, _type, _proto, _canonname, sockaddr in addr_infos:
        ip_str = sockaddr[0]
        if _is_private_ip(ip_str):
            raise HTTPException(
                status_code=400,
                detail="Git URL resolves to a private or reserved IP address (SSRF blocked)",
            )

    return url


def clone_git_repository(url: str, target_path: str, timeout: int = 120) -> None:
    """
    Execute hardened Git clone:
      - Uses shallow clone (--depth 1)
      - Disables Git hooks (core.hooksPath=/dev/null) to block code execution
      - Disables HTTP redirects (http.followRedirects=false) to prevent SSRF bypass
      - Disables file protocol (protocol.file.allow=never) to prevent local file reads
      - Disables symlinks (core.symlinks=false) to prevent symlink traversal
      - Wipes target_path on failure or timeout
    """
    git_configs = [
        "core.hooksPath=/dev/null",
        "http.followRedirects=false",
        "protocol.file.allow=never",
        "core.symlinks=false",
    ]
    try:
        import git
        from git.exc import GitCommandError
        try:
            git.Repo.clone_from(
                url,
                target_path,
                depth=1,
                c=git_configs,
                allow_unsafe_options=True,
                kill_after_timeout=timeout,
            )
            return
        except GitCommandError as e:
            shutil.rmtree(target_path, ignore_errors=True)
            raise HTTPException(
                status_code=400,
                detail=f"Failed to clone repository: {e.stderr or str(e)}",
            )
        except Exception as e:
            shutil.rmtree(target_path, ignore_errors=True)
            raise HTTPException(
                status_code=400,
                detail=f"Failed to clone repository: {str(e)}",
            )
    except ImportError:
        pass

    # Fallback to subprocess if GitPython is not present
    try:
        cmd = ["git", "clone", "--depth", "1"]
        for cfg in git_configs:
            cmd.extend(["-c", cfg])
        cmd.extend([url, target_path])
        subprocess.run(
            cmd,
            check=True,
            capture_output=True,
            timeout=timeout,
        )
    except subprocess.TimeoutExpired:
        shutil.rmtree(target_path, ignore_errors=True)
        raise HTTPException(status_code=400, detail="Git clone timed out")
    except subprocess.CalledProcessError as e:
        shutil.rmtree(target_path, ignore_errors=True)
        raise HTTPException(
            status_code=400,
            detail=f"Failed to clone repository: {e.stderr.decode('utf-8', errors='replace') if e.stderr else str(e)}",
        )


@router.post(
    "/upload",
    dependencies=[
        Depends(rate_limit(limit=5, window_seconds=60)),
        Depends(require_role(WRITE_ROLES)),  # Admin, Organization Owner, Developer
    ],
)
def upload_repository(
    request: Request,
    background_tasks: BackgroundTasks,
    file: Optional[UploadFile] = File(None),
    repository_url: Optional[str] = Form(None),
    project_name: Optional[str] = Form(None),
    analysis_type: str = Form("full"),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not file and not repository_url:
        raise HTTPException(
            status_code=400,
            detail="Must provide either a ZIP file or a Git repository URL",
        )

    # Compressed size pre-check (request-level, before we touch disk)
    if file and file.size and file.size > 500 * 1024 * 1024:
        raise HTTPException(
            status_code=413, detail="Archive too large. Compressed limit is 500 MB."
        )

    repo_id = str(uuid.uuid4())
    job_id = str(uuid.uuid4())

    # Set context variables for this API request's log entries
    job_id_var.set(job_id)
    repo_id_var.set(repo_id)

    final_project_name = project_name or (file.filename if file else repository_url)

    try:
        extract_path = None
        if file:
            # Extension check (defence-in-depth; magic bytes are authoritative)
            if not file.filename or not file.filename.lower().endswith(".zip"):
                raise HTTPException(
                    status_code=400,
                    detail="Only .zip files are supported for file upload",
                )

            # --- Save with magic-byte validation & compressed-size cap ---
            try:
                zip_path = storage.save_zip(file, repo_id)
            except ZipBombError:
                raise HTTPException(
                    status_code=413,
                    detail="Archive exceeds compressed size limit",
                )
            except ZipValidationError as ve:
                raise HTTPException(status_code=400, detail=str(ve))

            # --- Extract with Zip-Slip / bomb protection ---
            try:
                extract_path = storage.extract_zip(zip_path, repo_id)
            except (ZipBombError,):
                raise HTTPException(
                    status_code=413,
                    detail="ZIP bomb detected: archive exceeds extraction limits",
                )
            except (ZipSlipError, ZipValidationError) as ve:
                raise HTTPException(status_code=400, detail=str(ve))

        elif repository_url:
            # --- Strict URL validation + SSRF DNS check ---
            validated_url = validate_git_url(repository_url)

            extract_path = os.path.join("/tmp/codeatlas_workspace", repo_id)
            os.makedirs(extract_path, exist_ok=True)
            clone_git_repository(validated_url, extract_path)

        # Prevent duplicate jobs for the same repository if one is already running
        existing_job = (
            db.query(AnalysisJob)
            .filter(
                AnalysisJob.project_name == final_project_name,
                AnalysisJob.status.in_(
                    ["QUEUED", "INGESTING", "PARSING", "REASONING", "PERSISTING"]
                ),
            )
            .first()
        )
        if existing_job:
            logger.info(
                "repository analysis already in progress",
                extra={
                    "operation": "Duplicate Job Prevention",
                    "existing_job_id": existing_job.job_id,
                },
            )
            return {
                "message": "Repository analysis is already in progress",
                "repo_id": repo_id,
                "job_id": existing_job.job_id,
            }

        org_id = current_user.get("organization_id", "org-default") or "org-default"
        user_id = current_user.get("user_id")
        client_ip = get_client_ip(request)

        new_repo = Repository(
            repo_id=repo_id,
            user_id=user_id,
            name=final_project_name,
            url=repository_url,
            organization_id=org_id,
        )
        new_job = AnalysisJob(
            job_id=job_id,
            repo_id=repo_id,
            project_name=final_project_name,
            status="QUEUED",
            organization_id=org_id,
        )
        db.add(new_repo)
        db.flush()
        db.add(new_job)
        db.commit()

        # Audit log the repository upload event
        log_audit_event(
            user_id=user_id or "Anonymous",
            action="repo_upload",
            ip_address=client_ip,
            organization_id=org_id,
            details={
                "repo_id": repo_id,
                "job_id": job_id,
                "project_name": final_project_name,
                "upload_type": "git" if repository_url else "zip",
            },
        )

        enqueue_job(job_id, background_tasks, extract_path)
        logger.info(
            "repository analysis job queued",
            extra={"operation": "Queue Analysis Job", "job_id": job_id},
        )

        return {"message": "Repository accepted", "repo_id": repo_id, "job_id": job_id}
    except HTTPException:
        raise
    except Exception as e:
        storage.cleanup(repo_id)
        logger.error(
            "Failed to process upload",
            exc_info=True,
            extra={"operation": "Process Upload Error"},
        )
        raise HTTPException(
            status_code=500, detail=f"Failed to process upload: {str(e)}"
        )


@router.get("/", dependencies=[Depends(rate_limit(limit=60, window_seconds=60))])
def get_repositories(
    request: Request,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    sort_by: Optional[str] = Query("created_at", description="Allowlisted sort column"),
    order: Optional[str] = Query("desc", description="Allowlisted order: asc, desc"),
    search: Optional[str] = Query(None, description="Search term for repository name"),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col_name = (sort_by or "created_at").lower().strip()
    if col_name not in ALLOWED_REPO_SORT_COLUMNS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid sort column: {sort_by}. Allowed: {list(ALLOWED_REPO_SORT_COLUMNS.keys())}",
        )

    order_dir = (order or "desc").lower().strip()
    if order_dir not in ALLOWED_ORDERS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid sort order: {order}. Allowed: {list(ALLOWED_ORDERS)}",
        )

    column_expr = ALLOWED_REPO_SORT_COLUMNS[col_name]
    order_expr = column_expr.desc() if order_dir == "desc" else column_expr.asc()

    query = db.query(Repository.repo_id, Repository.name, Repository.organization_id)
    if str(current_user.get("role", "")).lower() != ROLE_ADMIN.lower():
        query = query.filter(
            Repository.organization_id == current_user.get("organization_id", "org-default")
        )

    if search:
        # Parameterized search escaping SQL LIKE wildcards
        escaped_search = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.filter(Repository.name.ilike(f"%{escaped_search}%"))

    repos = query.order_by(order_expr).offset(skip).limit(limit).all()
    return {"repositories": [{"repo_id": r.repo_id, "name": r.name} for r in repos]}


@router.get("/jobs", dependencies=[Depends(rate_limit(limit=60, window_seconds=60))])
def get_all_jobs(
    request: Request,
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    sort_by: Optional[str] = Query("created_at", description="Allowlisted sort column"),
    order: Optional[str] = Query("desc", description="Allowlisted order: asc, desc"),
    status: Optional[str] = Query(None, description="Allowlisted job status filter"),
    search: Optional[str] = Query(None, description="Search term for project name"),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    col_name = (sort_by or "created_at").lower().strip()
    if col_name not in ALLOWED_JOB_SORT_COLUMNS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid sort column: {sort_by}. Allowed: {list(ALLOWED_JOB_SORT_COLUMNS.keys())}",
        )

    order_dir = (order or "desc").lower().strip()
    if order_dir not in ALLOWED_ORDERS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid sort order: {order}. Allowed: {list(ALLOWED_ORDERS)}",
        )

    column_expr = ALLOWED_JOB_SORT_COLUMNS[col_name]
    order_expr = column_expr.desc() if order_dir == "desc" else column_expr.asc()

    query = db.query(
        AnalysisJob.job_id,
        AnalysisJob.repo_id,
        AnalysisJob.project_name,
        AnalysisJob.status,
        AnalysisJob.created_at,
        AnalysisJob.completed_at,
        AnalysisJob.organization_id,
    )
    if str(current_user.get("role", "")).lower() != ROLE_ADMIN.lower():
        query = query.filter(
            AnalysisJob.organization_id == current_user.get("organization_id", "org-default")
        )

    if status:
        norm_status = status.upper().strip()
        if norm_status not in ALLOWED_JOB_STATUSES:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid job status filter: {status}. Allowed: {list(ALLOWED_JOB_STATUSES)}",
            )
        query = query.filter(AnalysisJob.status == norm_status)

    if search:
        escaped_search = search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
        query = query.filter(AnalysisJob.project_name.ilike(f"%{escaped_search}%"))

    jobs = (
        query.order_by(order_expr)
        .offset(skip)
        .limit(limit)
        .all()
    )
    return {
        "jobs": [
            {
                "job_id": j.job_id,
                "repo_id": j.repo_id,
                "project_name": j.project_name,
                "status": j.status,
                "created_at": j.created_at.isoformat() if j.created_at else None,
                "completed_at": j.completed_at.isoformat() if j.completed_at else None,
                "organization_id": getattr(j, "organization_id", "org-default"),
            }
            for j in jobs
        ]
    }


@router.get(
    "/{repo_id}", dependencies=[Depends(rate_limit(limit=60, window_seconds=60))]
)
def get_repository(
    request: Request,
    repo_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = db.query(Repository).filter(Repository.repo_id == repo_id).first()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found")
    verify_org_access(getattr(repo, "organization_id", "org-default"), current_user)
    return {
        "repo_id": repo.repo_id,
        "name": repo.name,
        "organization_id": getattr(repo, "organization_id", "org-default"),
    }


@router.post(
    "/{repo_id}/reanalyze",
    dependencies=[
        Depends(rate_limit(limit=5, window_seconds=60)),
        Depends(require_role(WRITE_ROLES)),  # Viewer cannot trigger reanalysis
    ],
)
def reanalyze_repository(
    request: Request,
    repo_id: str,
    background_tasks: BackgroundTasks,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = db.query(Repository).filter(Repository.repo_id == repo_id).first()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found")

    verify_org_access(getattr(repo, "organization_id", "org-default"), current_user)

    # Prevent duplicate jobs for the same repository if one is already running
    existing_job = (
        db.query(AnalysisJob)
        .filter(
            AnalysisJob.repo_id == repo_id,
            AnalysisJob.status.in_(
                ["QUEUED", "INGESTING", "PARSING", "REASONING", "PERSISTING"]
            ),
        )
        .first()
    )
    if existing_job:
        logger.info(
            "re-analysis already in progress",
            extra={
                "operation": "Duplicate Job Prevention",
                "existing_job_id": existing_job.job_id,
            },
        )
        raise HTTPException(
            status_code=400, detail="Repository analysis is already in progress"
        )

    extract_path = f"/tmp/codeatlas_workspace/{repo_id}"

    if not repo.url:
        # ZIP upload — check if source still exists
        if not os.path.exists(extract_path):
            raise HTTPException(
                status_code=400,
                detail="Source code for this repository is no longer available on the server. Re-analysis requires a new upload.",
            )
    else:
        # We have a Git URL — validate it again (defence-in-depth) and re-clone
        validated_url = validate_git_url(repo.url)
        storage.cleanup(repo_id)
        os.makedirs(extract_path, exist_ok=True)
        clone_git_repository(validated_url, extract_path)

    new_job_id = str(uuid.uuid4())
    job_id_var.set(new_job_id)
    repo_id_var.set(repo_id)

    org_id = getattr(repo, "organization_id", "org-default") or "org-default"
    new_job = AnalysisJob(
        job_id=new_job_id,
        repo_id=repo_id,
        project_name=repo.name,
        status="QUEUED",
        organization_id=org_id,
    )
    db.add(new_job)
    db.commit()

    enqueue_job(new_job_id, background_tasks, extract_path)
    logger.info(
        "re-analysis job queued",
        extra={"operation": "Queue Re-analysis Job", "job_id": new_job_id},
    )

    return {"message": "Re-analysis started", "repo_id": repo_id, "job_id": new_job_id}


@router.get(
    "/jobs/{job_id}",
    dependencies=[Depends(rate_limit(limit=120, window_seconds=60))],
)
def get_job_status(
    request: Request,
    job_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = db.query(AnalysisJob).filter(AnalysisJob.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    verify_org_access(getattr(job, "organization_id", "org-default"), current_user)
    return {
        "job_id": job.job_id,
        "repo_id": job.repo_id,
        "project_name": job.project_name,
        "status": job.status,
        "error": job.error,
        "created_at": job.created_at.isoformat() if job.created_at else None,
        "completed_at": job.completed_at.isoformat() if job.completed_at else None,
        "findings": job.findings,
        "graph_preview": job.graph_preview,
        "organization_id": getattr(job, "organization_id", "org-default"),
    }


@router.delete(
    "/jobs/{job_id}",
    dependencies=[
        Depends(rate_limit(limit=30, window_seconds=60)),
        Depends(require_role(OWNER_ROLES)),  # Only Admin or Org Owner
    ],
)
def delete_job(
    request: Request,
    job_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = db.query(AnalysisJob).filter(AnalysisJob.job_id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    verify_org_access(getattr(job, "organization_id", "org-default"), current_user)
    db.delete(job)
    db.commit()
    return {"message": "Job deleted successfully"}


@router.delete(
    "/{repo_id}",
    dependencies=[
        Depends(rate_limit(limit=30, window_seconds=60)),
        Depends(require_role(OWNER_ROLES)),  # Only Admin or Org Owner
    ],
)
def delete_repository(
    request: Request,
    repo_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    repo = db.query(Repository).filter(Repository.repo_id == repo_id).first()
    if not repo:
        raise HTTPException(status_code=404, detail="Repository not found")
    verify_org_access(getattr(repo, "organization_id", "org-default"), current_user)

    # Delete associated jobs
    db.query(AnalysisJob).filter(AnalysisJob.repo_id == repo_id).delete()
    db.delete(repo)
    db.commit()
    storage.cleanup(repo_id)
    return {"message": "Repository deleted successfully"}
