import logging
import json
import os
import sys
import re
from datetime import datetime, timezone
import contextvars
from typing import Any

# Context variables to hold request-scoped metadata
request_id_var = contextvars.ContextVar("request_id", default=None)
job_id_var = contextvars.ContextVar("job_id", default=None)
repo_id_var = contextvars.ContextVar("repo_id", default=None)
user_id_var = contextvars.ContextVar("user_id", default=None)

# Sensitive dictionary keys to redact
SENSITIVE_KEYWORDS = {
    "password",
    "pass",
    "token",
    "secret",
    "authorization",
    "api_key",
    "jwt",
    "database_url",
    "cookie",
    "cookies",
    "access_token",
    "refresh_token",
    "csrf_token",
    "code_snippet",
    "raw_code",
    "ast_snippet",
    "private_key",
    "client_secret",
    "mfa_secret",
    "recovery_codes",
}

# Regex patterns for string scrubbing
SCRUB_REGEXES = [
    (
        re.compile(r"eyJ[A-Za-z0-9-_=]+\.[A-Za-z0-9-_=]+\.?[A-Za-z0-9-_.+/=]*"),
        "[REDACTED_JWT]",
    ),
    (
        re.compile(r"postgresql?://[^:]+:[^@\s\"']+@[^\s\"']+"),
        "postgresql://[REDACTED_CREDENTIALS]",
    ),
    (re.compile(r"(?i)bearer\s+[A-Za-z0-9-_.+/=]+"), "Bearer [REDACTED]"),
    (re.compile(r"sk-or-v1-[A-Za-z0-9]{20,}"), "[REDACTED_API_KEY]"),
    (
        re.compile(r"(?i)(access_token|refresh_token|csrf_token)=[^;\s]+"),
        r"\1=[REDACTED]",
    ),
    (re.compile(r"(?i)(password|passwd|pwd)\s*[=:]\s*[^\s,\"\']+"), r"\1=[REDACTED]"),
    (
        re.compile(
            r"-----BEGIN (?:[A-Z ]+)?PRIVATE KEY-----[\s\S]+?-----END (?:[A-Z ]+)?PRIVATE KEY-----"
        ),
        "[REDACTED_PRIVATE_KEY]",
    ),
]


def scrub_sensitive_data(data: Any) -> Any:
    """Recursively scrub sensitive keys, JWTs, DB URLs, and secrets from data."""
    if isinstance(data, dict):
        scrubbed = {}
        for k, v in data.items():
            k_lower = str(k).lower()
            if any(s in k_lower for s in SENSITIVE_KEYWORDS):
                scrubbed[k] = "[REDACTED]"
            else:
                scrubbed[k] = scrub_sensitive_data(v)
        return scrubbed
    elif isinstance(data, (list, tuple)):
        return [scrub_sensitive_data(item) for item in data]
    elif isinstance(data, str):
        cleaned = data
        for pattern, replacement in SCRUB_REGEXES:
            cleaned = pattern.sub(replacement, cleaned)
        return cleaned
    return data


class RedactingFormatter:
    """Shared methods for formatting logs safely and redacting sensitive data."""

    def format_exc_safe(self, exc_info):
        if not exc_info:
            return None
        import traceback

        tb_str = "".join(traceback.format_exception(*exc_info))
        return scrub_sensitive_data(tb_str)


class JSONFormatter(logging.Formatter, RedactingFormatter):
    """Formats log records as JSON with automatic sensitive data redaction."""

    def format(self, record):
        raw_msg = record.getMessage()
        clean_msg = scrub_sensitive_data(raw_msg)

        log_obj = {
            "timestamp": datetime.fromtimestamp(
                record.created, tz=timezone.utc
            ).isoformat(),
            "level": record.levelname,
            "service": "codeatlas-backend",
            "module": record.module,
            "message": clean_msg,
        }

        # Inject context variables if available
        req_id = request_id_var.get()
        if req_id:
            log_obj["request_id"] = req_id

        job_id = job_id_var.get()
        if job_id:
            log_obj["job_id"] = job_id

        repo_id = repo_id_var.get()
        if repo_id:
            log_obj["repository_id"] = repo_id

        user_id = user_id_var.get()
        if user_id:
            log_obj["user_id"] = user_id

        # Extra fields from 'extra' dict
        for key, val in record.__dict__.items():
            if key not in {
                "args",
                "asctime",
                "created",
                "exc_info",
                "exc_text",
                "filename",
                "funcName",
                "id",
                "levelname",
                "levelno",
                "lineno",
                "message",
                "module",
                "msecs",
                "msg",
                "name",
                "pathname",
                "process",
                "processName",
                "relativeCreated",
                "stack_info",
                "thread",
                "threadName",
            }:
                log_obj[key] = scrub_sensitive_data(val)

        if record.exc_info:
            log_obj["error_type"] = record.exc_info[0].__name__
            log_obj["exc_info"] = self.format_exc_safe(record.exc_info)

        return json.dumps(log_obj)


class HumanReadableFormatter(logging.Formatter, RedactingFormatter):
    """Formats log records as readable text for development with redaction."""

    def format(self, record):
        timestamp = datetime.fromtimestamp(record.created, tz=timezone.utc).isoformat()
        req_id = request_id_var.get()
        req_str = f" [req:{req_id[:8]}]" if req_id else ""
        job_id = job_id_var.get()
        job_str = f" [job:{job_id[:8]}]" if job_id else ""

        clean_msg = scrub_sensitive_data(record.getMessage())
        base_msg = f"{timestamp} | {record.levelname:<8} | {record.module}{req_str}{job_str} - {clean_msg}"

        # Add extras nicely formatted
        extras = {}
        for key, val in record.__dict__.items():
            if key not in {
                "args",
                "asctime",
                "created",
                "exc_info",
                "exc_text",
                "filename",
                "funcName",
                "id",
                "levelname",
                "levelno",
                "lineno",
                "message",
                "module",
                "msecs",
                "msg",
                "name",
                "pathname",
                "process",
                "processName",
                "relativeCreated",
                "stack_info",
                "thread",
                "threadName",
            }:
                extras[key] = scrub_sensitive_data(val)

        if extras:
            base_msg += f" | extras: {extras}"

        if record.exc_info:
            base_msg += f"\n{self.format_exc_safe(record.exc_info)}"

        return base_msg


class SensitiveDataFilter(logging.Filter):
    """Central logging filter that scrubs secrets on log records."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = scrub_sensitive_data(record.msg)
        if hasattr(record, "args") and record.args:
            if isinstance(record.args, dict):
                record.args = scrub_sensitive_data(record.args)
            elif isinstance(record.args, tuple):
                record.args = tuple(scrub_sensitive_data(a) for a in record.args)
        return True


def setup_logger(name="CodeAtlas"):
    logger = logging.getLogger(name)

    if logger.hasHandlers():
        logger.handlers.clear()

    logger.setLevel(logging.INFO)
    logger.addFilter(SensitiveDataFilter())

    handler = logging.StreamHandler(sys.stdout)

    # Use JSON formatting if in production
    env = (os.getenv("ENVIRONMENT") or os.getenv("ENV") or "development").lower()
    if env == "production":
        handler.setFormatter(JSONFormatter())
    else:
        handler.setFormatter(HumanReadableFormatter())

    logger.addHandler(handler)

    # Also override uvicorn access and error loggers
    for logger_name in ["uvicorn", "uvicorn.error", "uvicorn.access"]:
        uv_logger = logging.getLogger(logger_name)
        uv_logger.handlers = [handler]
        uv_logger.addFilter(SensitiveDataFilter())
        uv_logger.propagate = False

    return logger


logger = setup_logger()
