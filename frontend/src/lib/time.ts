/**
 * Parses an API timestamp. Some databases (SQLite in local runs) return
 * ISO strings with no timezone; the backend writes UTC, so treat those as
 * UTC rather than the browser's local time.
 */
export function parseApiDate(
  value: string | Date | null | undefined
): Date | null {
  if (!value) return null;
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : value;
  const hasZone = /([zZ]|[+-]\d\d:?\d\d)$/.test(value);
  const isDateTime = /^\d{4}-\d\d-\d\dT/.test(value);
  const date = new Date(isDateTime && !hasZone ? `${value}Z` : value);
  return Number.isNaN(date.getTime()) ? null : date;
}
