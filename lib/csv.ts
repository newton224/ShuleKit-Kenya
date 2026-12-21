/**
 * CSV for spreadsheet exports. Cells that begin with = + - @ (or tab/CR) are prefixed with an
 * apostrophe so Excel/Sheets never run attacker-controlled text as a formula ("CSV injection").
 */
export function csvCell(value: unknown): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s) && !(typeof value === "number" && Number.isFinite(value))) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
