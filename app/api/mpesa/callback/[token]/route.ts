import { NextResponse } from "next/server";
import { createServiceSupabase } from "@/lib/supabase/admin";
import { getMpesaConfig } from "@/lib/mpesa/config";
import { processStkCallback } from "@/lib/mpesa/callback";
import { safeEqual } from "@/lib/mpesa/protocol";

export const dynamic = "force-dynamic";
const MAX_BODY_BYTES = 20_000;

/**
 * Safaricom posts the payment result here. Daraja does not sign callbacks, so the URL itself
 * carries a long random secret (MPESA_CALLBACK_SECRET) and anything else gets a plain 404.
 * Even with the right secret, nothing is trusted blindly: the database only settles a payment
 * we created, for the exact amount, with a never-seen-before receipt.
 */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const cfg = getMpesaConfig();
  if (!cfg.ok || !safeEqual(token, cfg.config.callbackSecret)) {
    return new NextResponse("Not found", { status: 404 });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const db = createServiceSupabase();
  try {
    const result = await processStkCallback(body, async (a) => {
      const { data, error } = await db.rpc("settle_payment", {
        p_checkout: a.checkoutRequestId,
        p_code: a.resultCode,
        p_desc: a.resultDesc,
        p_amount: a.amount,
        p_receipt: a.receipt,
        p_payload: a.payload,
      });
      if (error) throw new Error(error.message);
      return String(data);
    });
    if (result.status === 200) {
      console.info("[mpesa] callback", result.outcome);
      if (["amount_mismatch", "duplicate_receipt", "invalid"].includes(result.outcome)) {
        console.error("[mpesa] callback needs review:", result.outcome);
      }
    }
    return NextResponse.json(result.body, { status: result.status });
  } catch (e) {
    // A 500 lets Safaricom's retry (if any) try again; the settlement is idempotent.
    console.error("[mpesa] callback processing failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
