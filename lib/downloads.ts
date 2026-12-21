import "server-only";
import { createServiceSupabase } from "@/lib/supabase/admin";

export type DownloadErrorCode = "not_purchased" | "download_limit_reached" | "file_unavailable" | "account_inactive" | "unknown";
export type DownloadResult = { ok: true; url: string; remaining: number | null } | { ok: false; code: DownloadErrorCode; message: string };

const MESSAGES: Record<DownloadErrorCode, string> = {
  not_purchased: "You have not purchased this resource.",
  download_limit_reached: "You have reached the download limit for this resource. Contact support if you need more downloads.",
  file_unavailable: "This file is temporarily unavailable. Please contact support.",
  account_inactive: "Your account cannot download files. Please contact support.",
  unknown: "We could not prepare your download. Please try again.",
};

const fail = (code: DownloadErrorCode): DownloadResult => ({ ok: false, code, message: MESSAGES[code] });

/**
 * Verifies the purchase, enforces the download limit, and returns a short-lived signed URL.
 * `userId` MUST come from the verified session.
 */
export async function createDownloadUrl(userId: string, resourceId: string): Promise<DownloadResult> {
  const db = createServiceSupabase();

  const { data, error } = await db.rpc("record_download", { p_user: userId, p_resource: resourceId });
  if (error || !data) {
    const msg = error?.message ?? "";
    for (const code of Object.keys(MESSAGES) as DownloadErrorCode[]) if (code !== "unknown" && msg.includes(code)) return fail(code);
    console.error("[download] record_download failed:", msg);
    return fail("unknown");
  }
  const rec = data as { download_id: string; storage_path: string; file_format: string; slug: string; used: number; limit: number };

  const { data: ttlRow } = await db.from("app_settings").select("value").eq("key", "signed_url_ttl_seconds").maybeSingle();
  const ttlRaw = Number(ttlRow?.value);
  const ttl = Number.isFinite(ttlRaw) ? Math.min(Math.max(Math.round(ttlRaw), 15), 600) : 60;

  const { data: signed, error: signError } = await db.storage
    .from("resources")
    .createSignedUrl(rec.storage_path, ttl, { download: `${rec.slug}.${rec.file_format}` });

  if (signError || !signed?.signedUrl) {
    console.error("[download] could not sign file:", signError?.message);
    // The customer got nothing, so do not count it against their limit.
    await db.from("downloads").delete().eq("id", rec.download_id);
    return fail("file_unavailable");
  }
  return { ok: true, url: signed.signedUrl, remaining: rec.limit > 0 ? Math.max(rec.limit - rec.used, 0) : null };
}
