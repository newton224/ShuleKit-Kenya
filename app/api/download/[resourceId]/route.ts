import { NextResponse } from "next/server";
import { z } from "zod";
import { getProfile, getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/public";
import { createDownloadUrl } from "@/lib/downloads";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

/** Returns a short-lived signed URL for a resource the signed-in user has bought. POST + JSON only (no CSRF via links or forms). */
export async function POST(request: Request, { params }: { params: Promise<{ resourceId: string }> }) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ ok: false, message: "Unsupported request." }, { status: 415 });
  }
  const { resourceId } = await params;
  if (!z.uuid().safeParse(resourceId).success) return NextResponse.json({ ok: false, message: "Not found." }, { status: 404 });
  if (!isSupabaseConfigured()) return NextResponse.json({ ok: false, message: "Downloads are unavailable right now." }, { status: 503 });

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, message: "Please sign in to download." }, { status: 401 });
  const profile = await getProfile();
  if (!profile || profile.status !== "active") return NextResponse.json({ ok: false, message: "Your account cannot download files." }, { status: 403 });

  if (!rateLimit(`download:${user.id}`, 20, 10 * 60).allowed) {
    return NextResponse.json({ ok: false, message: "Too many download requests. Please wait a few minutes." }, { status: 429 });
  }

  const result = await createDownloadUrl(user.id, resourceId);
  if (!result.ok) {
    const status = result.code === "not_purchased" ? 403 : result.code === "download_limit_reached" ? 429 : result.code === "account_inactive" ? 403 : 502;
    return NextResponse.json(result, { status });
  }
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
