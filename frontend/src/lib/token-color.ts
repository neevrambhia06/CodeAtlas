/**
 * Reads a colour token at runtime for places that need a literal colour
 * (SVG attributes in React Flow, canvas). Client-only; falls back to
 * `currentColor` during SSR or if the token is missing.
 */
export function tokenColor(
  name:
    | 'navy-500'
    | 'cloud'
    | 'cloud-muted'
    | 'lime'
    | 'critical'
    | 'warning'
    | 'good'
    | 'info'
): string {
  if (typeof window === 'undefined') return 'currentColor';
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(`--color-${name}`)
      .trim() || 'currentColor'
  );
}

/** One colour per architecture node type, shared by the graph and journey maps. */
export function nodeTypeColor(type: string | undefined): string {
  switch (type) {
    case 'frontend':
      return tokenColor('info');
    case 'api':
      return tokenColor('good');
    case 'service':
      return tokenColor('cloud');
    case 'database':
      return tokenColor('warning');
    default:
      return tokenColor('cloud-muted');
  }
}
