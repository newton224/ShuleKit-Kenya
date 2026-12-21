import { NextResponse } from "next/server";
import { getSessionUser, getProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/public";
import { checkoutError, startCheckout } from "@/lib/checkout";
import { checkoutSchema, parseCheckoutPhone } from "@/lib/validation/checkout";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  // JSON-only: a cross-site HTML form cannot send this content type, which blocks CSRF.
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    return NextResponse.json({ ok: false, message: "Unsupported request." }, { status: 415 });
  }
  if (!isSupabaseConfigured()) return NextResponse.json(checkoutError("payments_unavailable"), { status: 503 });

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, message: "Please sign in to check out." }, { status: 401 });
  const profile = await getProfile();
  if (!profile || profile.status !== "active") return NextResponse.json(checkoutError("account_inactive"), { status: 403 });

  const limit = rateLimit(`checkout:${user.id}`, 6, 10 * 60);
  if (!limit.allowed) {
    return NextResponse.json({ ok: false, message: `Too many attempts. Try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minute(s).` }, { status: 429 });
  }

  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }
  const parsed = checkoutSchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ ok: false, message: parsed.error.issues[0]?.message ?? "Invalid request." }, { status: 400 });

  const phone = parseCheckoutPhone(parsed.data.phone);
  if (parsed.data.phone && !phone) return NextResponse.json(checkoutError("invalid_phone"), { status: 400 });

  const result = await startCheckout({ userId: user.id, resourceIds: parsed.data.resourceIds, phone });
  return NextResponse.json(result, { status: result.ok ? 200 : result.code === "unknown" || result.code === "mpesa_rejected" ? 502 : result.code === "payments_unavailable" ? 503 : 409 });
}
