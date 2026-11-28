/**
 * Frontend sanitization utility for CodeAtlas.
 * Defangs dangerous HTML tags, javascript: URI schemes, and spreadsheet formula injection.
 */

const CSV_INJECTION_CHARS = ['=', '+', '-', '@', '\t', '\r'];

/**
 * Escape HTML special characters for safe rendering or text interpolation.
 */
export function escapeHtml(str: string | null | undefined): string {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Defang dangerous URI schemes (javascript:, data:, vbscript:) in URLs.
 */
export function sanitizeUrl(url: string | null | undefined): string {
  if (!url) return '#';
  const trimmed = url.trim().toLowerCase();
  if (trimmed.startsWith('javascript:') || trimmed.startsWith('data:') || trimmed.startsWith('vbscript:')) {
    return '#defanged-url';
  }
  return url;
}

/**
 * Protect against CSV Formula Injection (CWE-1236).
 * Prepends a single quote if string begins with =, +, -, @, tab, or carriage return.
 */
export function sanitizeCsvField(value: any): string {
  if (value === null || value === undefined) return '';
  let str = String(value).trim();
  if (CSV_INJECTION_CHARS.some(char => str.startsWith(char))) {
    str = `'${str}`;
  }
  return str.replace(/"/g, '""');
}

/**
 * Sanitize code snippets or AST references for safe presentation in reports and UI.
 */
export function sanitizeSnippet(snippet: string | null | undefined): string {
  if (!snippet) return '';
  // Strip control chars while preserving newlines and tabs
  return snippet
    .replace(/[\u0000-\u0008\u000B-\u000C\u000E-\u001F]/g, '')
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '[REDACTED_SCRIPT]');
}
