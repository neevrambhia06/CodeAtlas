"""
Security sanitizer for CodeAtlas reports, evidence, and code snippets.
Prevents Stored Cross-Site Scripting (XSS), HTML injection, and CSV Formula Injection (CWE-1236).
"""

import html
import re
from typing import Any, Dict, List, Union

# Regex to detect dangerous HTML tags or javascript schemes
_DANGEROUS_TAG_PATTERN = re.compile(
    r"<\s*(?:script|iframe|object|embed|svg|img|style|link|meta|applet|form|base)[^>]*>",
    re.IGNORECASE,
)
_EVENT_HANDLER_PATTERN = re.compile(
    r"<\s*[a-zA-Z0-9]+[^>]*?\s+on[a-zA-Z]+\s*=[^>]*>",
    re.IGNORECASE,
)
_DANGEROUS_ATTR_PATTERN = re.compile(
    r"<\s*[a-zA-Z0-9]+[^>]*?\s+(?:href|src|data|action)\s*=\s*['\"]?\s*(?:javascript|vbscript|data:text/html)[^>]*>",
    re.IGNORECASE,
)
_DANGEROUS_URI_PATTERN = re.compile(
    r"^\s*(?:javascript|data|vbscript):",
    re.IGNORECASE,
)
_EVENT_HANDLER_ATTR_PATTERN = re.compile(
    r"\bon([a-zA-Z]+)\s*=",
    re.IGNORECASE,
)
_CSV_INJECTION_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def escape_html_text(val: Any) -> str:
    """Escape all HTML special characters in string representation."""
    if val is None:
        return ""
    text = str(val)
    return html.escape(text, quote=True)


def sanitize_markdown_text(val: Any) -> str:
    """
    Sanitize text injected into Markdown reports.
    Escapes dangerous HTML tags (<script>, <iframe>, etc.), inline event handlers
    (onload=, onclick=), and neutralizes javascript: links.
    """
    if val is None:
        return ""
    text = str(val)
    # Replace dangerous tags with HTML-escaped representations
    text = _DANGEROUS_TAG_PATTERN.sub(
        lambda m: html.escape(m.group(0), quote=True), text
    )
    # Replace any elements with event handlers (e.g. <div onclick=...>) with escaped representation
    text = _EVENT_HANDLER_PATTERN.sub(
        lambda m: html.escape(m.group(0), quote=True), text
    )
    # Replace any elements with dangerous attribute protocols (e.g. <a href="javascript:...">)
    text = _DANGEROUS_ATTR_PATTERN.sub(
        lambda m: html.escape(m.group(0), quote=True), text
    )
    # Defang inline event handler attributes (e.g. onclick= -> defanged_click=)
    text = _EVENT_HANDLER_ATTR_PATTERN.sub(r"defanged_\1=", text)
    # Defang dangerous markdown link schemes [label](javascript:...)
    text = re.sub(
        r"\[([^\]]+)\]\(\s*(?:javascript|data|vbscript):([^\)]*)\)",
        r"[\1](#defanged-uri)",
        text,
        flags=re.IGNORECASE,
    )
    return text


def sanitize_csv_cell(val: Any) -> str:
    """
    Sanitize cell value to prevent CSV Formula / Command Injection (CWE-1236).
    If the field starts with =, +, -, @, tab, or carriage return (including after
    leading whitespace), prepends a single quote.
    """
    if val is None:
        return ""
    text = str(val)
    stripped = text.lstrip(" \t\r\n")
    if any(text.startswith(prefix) for prefix in _CSV_INJECTION_PREFIXES) or any(
        stripped.startswith(prefix) for prefix in _CSV_INJECTION_PREFIXES
    ):
        text = f"'{text}"
    # Escape internal double quotes for CSV formatting
    return text.replace('"', '""')


def sanitize_code_snippet(val: Any) -> str:
    """
    Sanitize code snippets and AST tokens.
    Escapes raw script and tag delimiters so snippets can be safely embedded in HTML or Markdown.
    """
    if val is None:
        return ""
    text = str(val)
    # Escape any HTML tags that might be embedded in strings or comments
    return html.escape(text, quote=True)


def sanitize_evidence_item(evidence: Dict[str, Any]) -> Dict[str, Any]:
    """Sanitize individual evidence trace."""
    clean = dict(evidence)
    if "reference" in clean and clean["reference"]:
        clean["reference"] = escape_html_text(clean["reference"])
    if "snippet_or_description" in clean and clean["snippet_or_description"]:
        clean["snippet_or_description"] = escape_html_text(
            clean["snippet_or_description"]
        )
    if "source_type" in clean and clean["source_type"]:
        clean["source_type"] = escape_html_text(clean["source_type"])
    return clean


def sanitize_data_structure(data: Any) -> Any:
    """
    Recursively sanitize strings inside nested dicts, lists, and primitives.
    Converts dangerous HTML tags to safe escaped representations.
    """
    if isinstance(data, dict):
        return {k: sanitize_data_structure(v) for k, v in data.items()}
    elif isinstance(data, list):
        return [sanitize_data_structure(item) for item in data]
    elif isinstance(data, str):
        # Escape HTML tags
        return html.escape(data, quote=True)
    return data
