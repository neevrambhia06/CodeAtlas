"""
Pre-LLM Secret Redaction Utility.

Masks sensitive values (AWS keys, JWTs, DB URLs, .env secrets, private keys,
high-entropy strings) with [REDACTED_SECRET] BEFORE code snippets are sent to
the LLM provider or stored in the evidence JSONB column.

Design rationale:
  - Regex catches structurally identifiable secrets.
  - Shannon entropy catches random-looking tokens that regex misses.
  - Short tokens (< 16 chars) are exempt from entropy-only flagging to avoid
    mangling variable names and common strings.
"""

import math
import re
from typing import Callable, Optional, Union

REDACTION_PLACEHOLDER = "[REDACTED_SECRET]"


def _replace_prefix_secret(m: re.Match) -> str:
    """Keep the prefix (e.g. 'KEY = ') and replace the secret value."""
    return m.group("prefix") + REDACTION_PLACEHOLDER


# --- Structural Patterns -----------------------------------------------------------
# Each tuple: (compiled regex, replacer function or None for full match, label)
_SECRET_RULES: list[tuple[re.Pattern, Optional[Callable[[re.Match], str]], str]] = [
    # AWS Access Key IDs (AKIA or ASIA followed by 16 alphanumeric characters)
    (
        re.compile(r"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b"),
        None,
        "AWS Key ID",
    ),
    # AWS Secret Access Keys (40-char base64 token after secret key label)
    (
        re.compile(
            r"(?P<prefix>(?:aws_secret_access_key|secret_access_key|AWS_SECRET)\s*[=:]\s*['\"]?)(?P<secret>[A-Za-z0-9/+=]{40})",
            re.IGNORECASE,
        ),
        _replace_prefix_secret,
        "AWS Secret Key",
    ),
    # JWTs (three base-64-url segments separated by dots)
    (
        re.compile(
            r"\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b"
        ),
        None,
        "JWT",
    ),
    # Database connection URLs with user:password credentials
    (
        re.compile(
            r"\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp|mssql)://[^\s'\"]+:[^\s'\"]+@[^\s'\"]+",
            re.IGNORECASE,
        ),
        None,
        "DB URL",
    ),
    # PEM-encoded private keys (multi-line)
    (
        re.compile(
            r"-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----[\s\S]*?-----END (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----"
        ),
        None,
        "Private Key",
    ),
    # Generic key-value secrets in code or .env (e.g., API_KEY=..., DB_PASSWORD=...)
    (
        re.compile(
            r"(?P<prefix>(?:SECRET|TOKEN|PASSWORD|API_KEY|APIKEY|AUTH|PRIVATE_KEY|SIGNING_KEY"
            r"|ENCRYPTION_KEY|DB_PASSWORD|DATABASE_URL|REDIS_URL|MONGO_URI|SESSION_SECRET"
            r"|JWT_SECRET|LLM_API_KEY)\s*[=:]\s*['\"]?)(?P<secret>[^\s'\"]{4,})",
            re.IGNORECASE,
        ),
        _replace_prefix_secret,
        "Named Secret / .env",
    ),
    # GitHub Personal Access Tokens
    (
        re.compile(r"\bghp_[A-Za-z0-9]{36}\b"),
        None,
        "GitHub PAT",
    ),
    # GitLab Personal Access Tokens
    (
        re.compile(r"\bglpat-[A-Za-z0-9\-]{20,}\b"),
        None,
        "GitLab PAT",
    ),
    # npm Access Tokens
    (
        re.compile(r"\bnpm_[A-Za-z0-9]{36}\b"),
        None,
        "npm Token",
    ),
    # Slack API Tokens
    (
        re.compile(r"\bxox[bporsab]-[A-Za-z0-9\-]{10,}\b"),
        None,
        "Slack Token",
    ),
]

# --- Entropy Threshold -------------------------------------------------------------
_ENTROPY_THRESHOLD = 4.5  # bits-per-character; typical English prose ~3.5-4.0
_ENTROPY_MIN_LENGTH = 16  # don't flag short identifiers


def _shannon_entropy(s: str) -> float:
    """Calculate the Shannon entropy (bits per character) of *s*."""
    if not s:
        return 0.0
    freq: dict[str, int] = {}
    for ch in s:
        freq[ch] = freq.get(ch, 0) + 1
    length = len(s)
    return -sum((count / length) * math.log2(count / length) for count in freq.values())


def _is_high_entropy_token(token: str) -> bool:
    """Return True when *token* looks like a randomly-generated secret."""
    if len(token) < _ENTROPY_MIN_LENGTH:
        return False
    return _shannon_entropy(token) >= _ENTROPY_THRESHOLD


def redact_secrets(text: str) -> str:
    """
    Return a copy of *text* with all detected secrets replaced by
    ``[REDACTED_SECRET]``.

    Safe for use on code snippets, .env files, and free-form text that
    may be sent to an LLM or persisted in an evidence column.
    """
    if not text:
        return text

    result = text

    for pattern, replacer, _label in _SECRET_RULES:
        if replacer is not None:
            result = pattern.sub(replacer, result)
        else:
            result = pattern.sub(REDACTION_PLACEHOLDER, result)

    # Second pass: high-entropy tokens that survived regex
    result = _redact_high_entropy_tokens(result)

    return result


# Token splitter: finds runs of non-whitespace that might be secrets
_TOKEN_RE = re.compile(r"[A-Za-z0-9/+=_\-]{16,}")


def _redact_high_entropy_tokens(text: str) -> str:
    """Replace high-entropy tokens that weren't caught by structural patterns."""

    def _replacer(m: re.Match) -> str:
        token = m.group()
        if REDACTION_PLACEHOLDER in token:
            return token  # already redacted
        if _is_high_entropy_token(token):
            return REDACTION_PLACEHOLDER
        return token

    return _TOKEN_RE.sub(_replacer, text)


# ---------------------------------------------------------------------------
# Convenience: deep-redact a dict tree (for evidence JSONB payloads)
# ---------------------------------------------------------------------------


def redact_dict(obj: Union[dict, list, str, None]) -> Union[dict, list, str, None]:
    """
    Recursively walk *obj* (dict / list / str) and redact secrets in every
    string value.  Returns a **new** object — the original is never mutated.
    """
    if obj is None:
        return None
    if isinstance(obj, str):
        return redact_secrets(obj)
    if isinstance(obj, list):
        return [redact_dict(item) for item in obj]
    if isinstance(obj, dict):
        return {k: redact_dict(v) for k, v in obj.items()}
    return obj  # int, float, bool — pass through
