"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminContext, audit } from "@/lib/admin";
import type { ActionState } from "@/lib/action-state";

const schema = z.object({
  paymentId: z.uuid(),
  receipt: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{8,12}$/, "Enter the M-Pesa receipt code exactly as on the M-Pesa message (letters and numbers only)."),
});

/**
 * For a payment whose callback never arrived: an admin who has SEEN the real M-Pesa message
 * (or statement line) enters its receipt code. The payment is then settled through the same
 * database function as a real callback, so the amount rule and receipt-reuse rule still apply.
 */
export async function confirmPaymentManually(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  const parsed = schema.safeParse({ paymentId: formData.get("paymentId"), receipt: formData.get("receipt") });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const { data: payment } = await ctx.db
    .from("payments")
    .select("id,amount,checkout_request_id,transaction_status")
    .eq("id", parsed.data.paymentId)
    .maybeSingle();
  if (!payment || !payment.checkout_request_id) return { error: "That payment cannot be confirmed manually." };
  if (!["pending", "timeout"].includes(payment.transaction_status as string)) return { error: "Only pending or timed-out payments can be confirmed." };

  const { data: outcome, error } = await ctx.db.rpc("settle_payment", {
    p_checkout: payment.checkout_request_id,
    p_code: 0,
    p_desc: "Confirmed manually by an administrator",
    p_amount: payment.amount,
    p_receipt: parsed.data.receipt,
    p_payload: { source: "admin_manual", admin: ctx.adminEmail },
  });
  if (error) {
    console.error("[admin] manual confirm failed:", error.message);
    return { error: "The database refused this confirmation." };
  }
  await audit(ctx, "payment.confirm_manually", "payment", parsed.data.paymentId, { receipt: parsed.data.receipt, outcome });
  revalidatePath("/admin/payments");
  if (outcome === "success") return { ok: true, message: "Payment confirmed and the customer's resources have been unlocked." };
  if (outcome === "duplicate_receipt") return { error: "That receipt code was already used for another payment." };
  return { error: `Not applied (${String(outcome)}).` };
}
