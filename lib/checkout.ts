import "server-only";
import { createServiceSupabase } from "@/lib/supabase/admin";
import { getMpesaConfig } from "@/lib/mpesa/config";
import { DarajaError, stkPush } from "@/lib/mpesa/daraja";
import { accountReference } from "@/lib/mpesa/protocol";

export type CheckoutErrorCode =
  | "empty_cart"
  | "too_many_items"
  | "resource_unavailable"
  | "already_purchased"
  | "invalid_phone"
  | "payment_in_progress"
  | "account_inactive"
  | "payments_unavailable"
  | "mpesa_rejected"
  | "unknown";

export type CheckoutResult =
  | { ok: true; orderId: string; orderNumber: string; free: boolean }
  | { ok: false; code: CheckoutErrorCode; message: string };

const MESSAGES: Record<CheckoutErrorCode, string> = {
  empty_cart: "Your cart is empty.",
  too_many_items: "You can check out up to 20 items at a time.",
  resource_unavailable: "One of the items in your cart is no longer available. Please review your cart.",
  already_purchased: "You already own one of these resources. Find it under My Downloads, or remove it from your cart.",
  invalid_phone: "Enter a valid Safaricom number, for example 0712 345 678.",
  payment_in_progress: "You already have an M-Pesa prompt waiting. Check your phone, or try again in a few minutes.",
  account_inactive: "Your account cannot place orders. Please contact support.",
  payments_unavailable: "M-Pesa payments are not available right now. You have not been charged. Please try again later.",
  mpesa_rejected: "We could not send the M-Pesa prompt to your phone. You have not been charged. Please check the number and try again.",
  unknown: "Something went wrong while starting your order. You have not been charged. Please try again.",
};

export function checkoutError(code: CheckoutErrorCode): CheckoutResult {
  return { ok: false, code, message: MESSAGES[code] };
}

function codeFromDbError(message: string): CheckoutErrorCode {
  for (const code of Object.keys(MESSAGES) as CheckoutErrorCode[]) {
    if (message.includes(code)) return code;
  }
  return "unknown";
}

/**
 * Creates the order on the server (prices come from the database) and, for paid carts,
 * sends the M-Pesa prompt. `userId` MUST come from the verified session, never from the request.
 */
export async function startCheckout(input: { userId: string; resourceIds: string[]; phone: string | null }): Promise<CheckoutResult> {
  const db = createServiceSupabase();

  const { data, error } = await db.rpc("create_checkout", {
    p_user: input.userId,
    p_resource_ids: input.resourceIds,
    p_phone: input.phone,
  });
  if (error || !data) {
    const code = codeFromDbError(error?.message ?? "");
    if (code === "unknown") console.error("[checkout] create_checkout failed:", error?.message);
    return checkoutError(code);
  }

  const created = data as { order_id: string; order_number: string; payment_id?: string; free: boolean; total: number };
  if (created.free) return { ok: true, orderId: created.order_id, orderNumber: created.order_number, free: true };

  const failPush = async (reason: string) => {
    const { error: failError } = await db.rpc("fail_initiated_payment", { p_payment: created.payment_id, p_desc: reason });
    if (failError) console.error("[checkout] could not mark payment failed:", failError.message);
  };

  const cfg = getMpesaConfig();
  if (!cfg.ok) {
    console.error("[checkout] M-Pesa is not configured. Missing:", cfg.missing.join(", "));
    await failPush("M-Pesa is not configured");
    return checkoutError("payments_unavailable");
  }

  try {
    const push = await stkPush(cfg.config, {
      amount: created.total,
      phone: input.phone!,
      accountReference: accountReference(created.order_number),
      description: "ShuleKit",
    });
    const { error: attachError } = await db.rpc("attach_stk_request", {
      p_payment: created.payment_id,
      p_merchant: push.merchantRequestId,
      p_checkout: push.checkoutRequestId,
    });
    if (attachError) {
      // The prompt is on the customer's phone, so do NOT fail the order. The payment stays 'initiated'
      // and reconciliation / the callback will settle it. Log loudly.
      console.error("[checkout] STK sent but could not be recorded:", attachError.message, push.checkoutRequestId);
    }
    return { ok: true, orderId: created.order_id, orderNumber: created.order_number, free: false };
  } catch (e) {
    console.error("[checkout] STK push failed:", e instanceof Error ? e.message : e);
    await failPush(e instanceof DarajaError ? "M-Pesa request was not accepted" : "Could not reach M-Pesa");
    return checkoutError("mpesa_rejected");
  }
}
