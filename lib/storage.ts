/** Buckets that are intentionally public. Paid files live in a private bucket and are never linked here. */
export const PUBLIC_BUCKETS = { covers: "covers", previews: "previews", promo: "promo" } as const;

export function publicStorageUrl(bucket: keyof typeof PUBLIC_BUCKETS, path: string | null | undefined): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!base || !path) return null;
  const safePath = path
    .split("/")
    .map((part) => encodeURIComponent(part))
    .join("/");
  return `${base.replace(/\/+$/, "")}/storage/v1/object/public/${PUBLIC_BUCKETS[bucket]}/${safePath}`;
}
