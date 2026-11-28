import os
import sentry_sdk
from sentry_sdk.integrations.fastapi import FastApiIntegration
from sentry_sdk.integrations.starlette import StarletteIntegration
from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration
from core.logger import request_id_var, job_id_var, repo_id_var, user_id_var

def before_send(event, hint):
    """
    Scrub sensitive data before sending to Sentry.
    """
    if "request" in event and "headers" in event["request"]:
        headers = event["request"]["headers"]
        for sensitive in ["authorization", "cookie", "x-api-key"]:
            if sensitive in headers:
                headers[sensitive] = "[Filtered]"

    # Prevent expected HTTP errors from flooding Sentry
    if "exc_info" in hint:
        exc_type, exc_value, tb = hint["exc_info"]
        # Fastapi/Starlette HTTP exceptions (e.g. 404, 401, 400) shouldn't be captured as unhandled errors
        # unless they are 500s.
        if hasattr(exc_value, "status_code") and getattr(exc_value, "status_code") < 500:
            return None

    return event

def setup_sentry():
    sentry_dsn = os.getenv("SENTRY_DSN")
    if not sentry_dsn:
        return

    env = os.getenv("ENVIRONMENT", "development").lower()
    
    sentry_sdk.init(
        dsn=sentry_dsn,
        environment=env,
        traces_sample_rate=1.0 if env != "production" else 0.1,
        profiles_sample_rate=1.0 if env != "production" else 0.1,
        integrations=[
            StarletteIntegration(transaction_style="url"),
            FastApiIntegration(transaction_style="url"),
            SqlalchemyIntegration(),
        ],
        before_send=before_send,
    )

def set_sentry_context():
    """Extract context variables and set them in Sentry."""
    if not os.getenv("SENTRY_DSN"):
        return
        
    req_id = request_id_var.get()
    if req_id:
        sentry_sdk.set_tag("request_id", req_id)
        
    job_id = job_id_var.get()
    if job_id:
        sentry_sdk.set_tag("job_id", job_id)
        
    repo_id = repo_id_var.get()
    if repo_id:
        sentry_sdk.set_tag("repository_id", repo_id)
        
    user_id = user_id_var.get()
    if user_id:
        sentry_sdk.set_user({"id": user_id})

def capture_exception_with_context(exc: Exception, error_category: str = "api_error"):
    """
    Capture an exception manually with custom categorization.
    Categories: api_error, database_error, llm_error, parser_error, analysis_error, timeout_error
    """
    if not os.getenv("SENTRY_DSN"):
        return
        
    set_sentry_context()
    sentry_sdk.set_tag("error_category", error_category)
    sentry_sdk.capture_exception(exc)
