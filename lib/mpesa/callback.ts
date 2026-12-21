import { parseStkCallback } from "@/lib/mpesa/protocol";

export type SettleFn = (args: {
  checkoutRequestId: string;
  resultCode: number;
  resultDesc: string;
  amount: number | null;
  receipt: string | null;
  payload: unknown;
}) => Promise<string>;

/** What we reply to Safaricom. They only need a 200 with this shape; it does not mean "paid". */
export const DARAJA_ACK = { ResultCode: 0, ResultDesc: "Accepted" } as const;

export type CallbackOutcome = { status: 200; body: typeof DARAJA_ACK; outcome: string } | { status: 400; body: { error: string } };

/**
 * Handles an STK callback body. Parsing is strict; everything else (is this a payment we
 * know, is the amount right, is the receipt new, is it a replay) is decided inside the
 * database function so the rules hold no matter which code path calls it.
 */
export async function processStkCallback(body: unknown, settle: SettleFn): Promise<CallbackOutcome> {
  const cb = parseStkCallback(body);
  if (!cb) return { status: 400, body: { error: "Malformed callback" } };
  const outcome = await settle({
    checkoutRequestId: cb.checkoutRequestId,
    resultCode: cb.resultCode,
    resultDesc: cb.resultDesc,
    amount: cb.amount,
    receipt: cb.receipt,
    payload: body,
  });
  return { status: 200, body: DARAJA_ACK, outcome };
}
