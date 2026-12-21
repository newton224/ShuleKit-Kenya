/**
 * Only same-site relative paths are allowed as post-login destinations.
 * Anything else (absolute URLs, protocol-relative `//evil.com`, backslash tricks,
 * control characters) falls back to a safe default, preventing open redirects.
 */
export function safeNextPath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value || typeof value !== "string") return fallback;
  if (value.length > 300) return fallback;
  if (!value.startsWith("/")) return fallback;
  if (value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;
  try {
    const parsed = new URL(value, "http://localhost");
    if (parsed.origin !== "http://localhost") return fallback;
  } catch {
    return fallback;
  }
  return value;
}
