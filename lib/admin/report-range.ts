/** Date-range helpers for reports. Dates are Kenya calendar days (YYYY-MM-DD). */
const DAY = 24 * 60 * 60 * 1000;
const iso = (d: Date) => d.toISOString().slice(0, 10);

export function nairobiToday(now = new Date()): string {
  return iso(new Date(now.getTime() + 3 * 60 * 60 * 1000));
}

export type Range = { from: string; to: string };

/** Validates ?from&to; falls back to the last 30 days. Ranges are capped at 366 days. */
export function parseRange(from: string | undefined, to: string | undefined, now = new Date()): Range {
  const today = nairobiToday(now);
  const valid = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && iso(new Date(`${s}T00:00:00Z`)) === s;
  let end = valid(to) ? to : today;
  let start = valid(from) ? from : iso(new Date(Date.parse(`${end}T00:00:00Z`) - 29 * DAY));
  if (start > end) [start, end] = [end, start];
  const span = (Date.parse(`${end}T00:00:00Z`) - Date.parse(`${start}T00:00:00Z`)) / DAY;
  if (span > 365) start = iso(new Date(Date.parse(`${end}T00:00:00Z`) - 365 * DAY));
  return { from: start, to: end };
}

/** Instants (with the +03:00 offset) that bound a Kenya-day range, for timestamp filters. */
export function rangeInstants(r: Range): { start: string; end: string } {
  return { start: `${r.from}T00:00:00+03:00`, end: `${r.to}T23:59:59.999+03:00` };
}
