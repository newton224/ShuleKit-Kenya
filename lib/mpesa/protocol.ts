/**
 * Pure helpers for the Safaricom Daraja "M-Pesa Express" (STK Push) protocol.
 * No network, no secrets, no framework imports - so every rule here is unit tested.
 */
import { createHash, timingSafeEqual } from "node:crypto";

/** Daraja timestamp: YYYYMMDDHHmmss. Kenya time (UTC+3, no daylight saving). */
export function darajaTimestamp(now: Date = new Date()): string {
  const eat = new Date(now.getTime() + 3 * 60 * 60 * 1000);
  const p = (n: number, len = 2) => String(n).padStart(len, "0");
  return `${eat.getUTCFullYear()}${p(eat.getUTCMonth() + 1)}${p(eat.getUTCDate())}${p(eat.getUTCHours())}${p(eat.getUTCMinutes())}${p(eat.getUTCSeconds())}`;
}

/** Password = base64(shortcode + passkey + timestamp). */
export function darajaPassword(shortcode: string, passkey: string, timestamp: string): string {
  return Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");
}

/** Constant-time string comparison (used for the secret callback path token). */
export function safeEqual(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

export type StkCallback = {
  checkoutRequestId: string;
  merchantRequestId: string | null;
  resultCode: number;
  resultDesc: string;
  amount: number | null;
  receipt: string | null;
  phone: string | null;
};

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Parses the body Safaricom POSTs to our callback URL. Returns null for anything that is
 * not a well-formed STK callback. The values are still UNTRUSTED here: the database
 * checks the CheckoutRequestID, amount and receipt before anything is granted.
 */
export function parseStkCallback(body: unknown): StkCallback | null {
  if (!isRecord(body) || !isRecord(body.Body) || !isRecord(body.Body.stkCallback)) return null;
  const cb = body.Body.stkCallback;

  const checkoutRequestId = typeof cb.CheckoutRequestID === "string" ? cb.CheckoutRequestID.trim() : "";
  if (!checkoutRequestId || checkoutRequestId.length > 100) return null;

  const code = typeof cb.ResultCode === "string" ? Number(cb.ResultCode) : cb.ResultCode;
  if (typeof code !== "number" || !Number.isInteger(code)) return null;

  const meta = new Map<string, unknown>();
  const items = isRecord(cb.CallbackMetadata) && Array.isArray(cb.CallbackMetadata.Item) ? cb.CallbackMetadata.Item : [];
  for (const item of items) {
    if (isRecord(item) && typeof item.Name === "string") meta.set(item.Name, item.Value);
  }

  const rawAmount = meta.get("Amount");
  const amount = typeof rawAmount === "number" ? rawAmount : typeof rawAmount === "string" && rawAmount.trim() !== "" ? Number(rawAmount) : null;
  const rawReceipt = meta.get("MpesaReceiptNumber");
  const receipt = typeof rawReceipt === "string" && /^[A-Za-z0-9]{6,20}$/.test(rawReceipt.trim()) ? rawReceipt.trim() : null;
  const rawPhone = meta.get("PhoneNumber");

  return {
    checkoutRequestId,
    merchantRequestId: typeof cb.MerchantRequestID === "string" ? cb.MerchantRequestID : null,
    resultCode: code,
    resultDesc: typeof cb.ResultDesc === "string" ? cb.ResultDesc.slice(0, 300) : "",
    amount: amount !== null && Number.isFinite(amount) ? amount : null,
    receipt,
    phone: rawPhone === undefined || rawPhone === null ? null : String(rawPhone),
  };
}

/** Plain-language reason shown to the customer for a Daraja result code. */
export function describeResultCode(code: number | null | undefined): string {
  switch (code) {
    case 0:
      return "Payment received.";
    case 1:
      return "Your M-Pesa balance is too low for this payment.";
    case 1032:
      return "You cancelled the M-Pesa prompt on your phone.";
    case 1037:
      return "The M-Pesa prompt timed out. Make sure your phone is on and has network, then try again.";
    case 2001:
      return "The M-Pesa PIN entered was wrong.";
    case 1019:
    case 1025:
    case 1001:
      return "M-Pesa could not process this request. Please try again in a moment.";
    default:
      return "The payment was not completed. You have not been charged for this order.";
  }
}

/** Builds the callback URL Safaricom will call: <base>/<secret>. */
export function buildCallbackUrl(base: string, secret: string): string {
  return `${base.replace(/\/+$/, "")}/${encodeURIComponent(secret)}`;
}

/** Short reference shown on the customer's M-Pesa statement (Daraja limit: 12 characters). */
export function accountReference(orderNumber: string): string {
  const tail = orderNumber.split("-").pop() ?? "";
  return `SK${tail}`.slice(0, 12);
}
