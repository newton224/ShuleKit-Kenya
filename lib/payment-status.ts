import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { createServiceSupabase } from "@/lib/supabase/admin";
import { getMpesaConfig } from "@/lib/mpesa/config";
import { stkQuery } from "@/lib/mpesa/daraja";
import { describeResultCode } from "@/lib/mpesa/protocol";

export type OrderStatus = {
  orderId: string;
  orderNumber: string;
  total: number;
  paymentStatus: "pending" | "paid" | "failed" | "cancelled";
  /** True when nothing further will change (stop polling). */
  final: boolean;
  receipt: string | null;
  message: string | null;
  phoneLast4: string | null;
  items: { title: string; slug: string; price: number }[];
};

type Row = {
  id: string;
  order_number: string;
  total_amount: number;
  payment_status: OrderStatus["paymentStatus"];
  items: { price_at_purchase: number; resource: { title: string; slug: string } | null }[];
  payments: { transaction_status: string; mpesa_receipt_number: string | null; result_desc: string | null; phone_number: string; created_at: string }[];
};

/** Reads an order as the signed-in user. Row Level Security means someone else's order comes back as null. */
export async function getOrderStatus(orderId: string): Promise<OrderStatus | null> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("orders")
    .select(
      "id,order_number,total_amount,payment_status,items:order_items(price_at_purchase,resource:resources(title,slug)),payments(transaction_status,mpesa_receipt_number,result_desc,phone_number,created_at)",
    )
    .eq("id", orderId)
    .maybeSingle();
  if (error) console.error("[payment-status] read failed:", error.message);
  if (!data) return null;

  const row = data as unknown as Row;
  const latest = [...row.payments].sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
  const paymentStatus = row.payment_status;
  const final = paymentStatus !== "pending";

  let message: string | null = null;
  if (paymentStatus === "failed" || paymentStatus === "cancelled") {
    message = latest?.result_desc && /mismatch/i.test(latest.result_desc)
      ? "We received a payment that did not match this order, so it was not applied. Our team will review it. Please contact support with your order number."
      : describeFailure(latest?.result_desc ?? null, paymentStatus);
  }

  return {
    orderId: row.id,
    orderNumber: row.order_number,
    total: row.total_amount,
    paymentStatus,
    final,
    receipt: latest?.mpesa_receipt_number ?? null,
    message,
    phoneLast4: latest?.phone_number ? latest.phone_number.slice(-4) : null,
    items: row.items.map((i) => ({ title: i.resource?.title ?? "Resource", slug: i.resource?.slug ?? "", price: i.price_at_purchase })),
  };
}

function describeFailure(desc: string | null, status: string): string {
  if (status === "cancelled") return describeResultCode(1032);
  if (desc && /insufficient|balance/i.test(desc)) return describeResultCode(1);
  if (desc && /pin/i.test(desc)) return describeResultCode(2001);
  if (desc && /timeout|unreachable|expired/i.test(desc)) return describeResultCode(1037);
  return describeResultCode(-1);
}

// Daraja's query API is rate limited; ask about each payment at most every 15 seconds per server instance.
const lastQueried = new Map<string, number>();

/**
 * Safety net for lost callbacks. Call only AFTER ownership of the order has been confirmed
 * (getOrderStatus returned it). Definitive failures reported by Daraja are applied; a reported
 * success is NOT applied (no receipt is available), we keep waiting for the callback.
 */
export async function reconcileOrder(orderId: string): Promise<void> {
  const db = createServiceSupabase();
  const { data: payment } = await db
    .from("payments")
    .select("id,transaction_status,checkout_request_id,created_at")
    .eq("order_id", orderId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!payment) return;

  const ageSeconds = (Date.now() - new Date(payment.created_at as string).getTime()) / 1000;

  if (payment.transaction_status === "initiated") {
    // The server stopped between creating the order and sending the prompt.
    if (ageSeconds > 120) await db.rpc("fail_initiated_payment", { p_payment: payment.id, p_desc: "The payment prompt was never sent" });
    return;
  }
  if (payment.transaction_status !== "pending" || !payment.checkout_request_id || ageSeconds < 40) return;

  const key = payment.checkout_request_id as string;
  const last = lastQueried.get(key) ?? 0;
  if (Date.now() - last < 15_000) return;
  lastQueried.set(key, Date.now());
  if (lastQueried.size > 5000) lastQueried.clear();

  const cfg = getMpesaConfig();
  if (!cfg.ok) return;
  try {
    const result = await stkQuery(cfg.config, key);
    if (result.state === "failed") {
      await db.rpc("settle_payment", {
        p_checkout: key,
        p_code: result.resultCode,
        p_desc: result.resultDesc,
        p_amount: null,
        p_receipt: null,
        p_payload: { source: "stk_query", ...result },
      });
    }
  } catch (e) {
    console.error("[reconcile] STK query failed:", e instanceof Error ? e.message : e);
  }
}
