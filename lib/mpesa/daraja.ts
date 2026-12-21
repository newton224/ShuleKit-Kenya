import "server-only";
import type { MpesaConfig } from "@/lib/mpesa/config";
import { darajaPassword, darajaTimestamp } from "@/lib/mpesa/protocol";

/** An error talking to Daraja. `message` is safe to log; customers only ever see a generic line. */
export class DarajaError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "DarajaError";
  }
}

const TIMEOUT_MS = 20_000;
let tokenCache: { key: string; token: string; expiresAt: number } | null = null;

export function resetDarajaTokenCache() {
  tokenCache = null;
}

async function request(url: string, init: RequestInit): Promise<{ status: number; json: Record<string, unknown> }> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (e) {
    throw new DarajaError(`Could not reach Daraja: ${e instanceof Error ? e.message : "network error"}`);
  }
  let json: Record<string, unknown> = {};
  try {
    const parsed: unknown = await res.json();
    if (parsed && typeof parsed === "object") json = parsed as Record<string, unknown>;
  } catch {
    /* non-JSON error body */
  }
  return { status: res.status, json };
}

/** OAuth access token, cached until shortly before it expires. */
export async function getAccessToken(cfg: MpesaConfig, force = false): Promise<string> {
  const key = `${cfg.baseUrl}|${cfg.consumerKey}`;
  if (!force && tokenCache && tokenCache.key === key && tokenCache.expiresAt > Date.now() + 30_000) return tokenCache.token;

  const basic = Buffer.from(`${cfg.consumerKey}:${cfg.consumerSecret}`).toString("base64");
  const { status, json } = await request(`${cfg.baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
    method: "GET",
    headers: { Authorization: `Basic ${basic}` },
  });
  const token = typeof json.access_token === "string" ? json.access_token : null;
  if (status !== 200 || !token) {
    throw new DarajaError(`Daraja rejected the credentials (HTTP ${status}). Check MPESA_CONSUMER_KEY / MPESA_CONSUMER_SECRET and MPESA_ENV.`, status);
  }
  const ttl = Number(json.expires_in);
  tokenCache = { key, token, expiresAt: Date.now() + (Number.isFinite(ttl) && ttl > 60 ? ttl : 3000) * 1000 };
  return token;
}

/** Authenticated POST. Retries once with a fresh token if Daraja says the token is stale. */
async function authedPost(cfg: MpesaConfig, path: string, body: Record<string, unknown>) {
  const call = async (force: boolean) => {
    const token = await getAccessToken(cfg, force);
    return request(`${cfg.baseUrl}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  };
  const first = await call(false);
  return first.status === 401 ? call(true) : first;
}

export type StkPushResult = { merchantRequestId: string; checkoutRequestId: string; customerMessage: string };

/** Sends the M-Pesa PIN prompt to the customer's phone. */
export async function stkPush(
  cfg: MpesaConfig,
  input: { amount: number; phone: string; accountReference: string; description: string },
): Promise<StkPushResult> {
  const timestamp = darajaTimestamp();
  const { status, json } = await authedPost(cfg, "/mpesa/stkpush/v1/processrequest", {
    BusinessShortCode: cfg.shortcode,
    Password: darajaPassword(cfg.shortcode, cfg.passkey, timestamp),
    Timestamp: timestamp,
    TransactionType: cfg.transactionType,
    Amount: input.amount,
    PartyA: input.phone,
    PartyB: cfg.partyB,
    PhoneNumber: input.phone,
    CallBackURL: cfg.callbackUrl,
    AccountReference: input.accountReference,
    TransactionDesc: input.description,
  });

  const checkoutRequestId = typeof json.CheckoutRequestID === "string" ? json.CheckoutRequestID : "";
  const merchantRequestId = typeof json.MerchantRequestID === "string" ? json.MerchantRequestID : "";
  if (status !== 200 || String(json.ResponseCode) !== "0" || !checkoutRequestId) {
    const reason = String(json.errorMessage ?? json.ResponseDescription ?? json.errorCode ?? `HTTP ${status}`);
    throw new DarajaError(`STK push was not accepted: ${reason}`, status);
  }
  return { merchantRequestId, checkoutRequestId, customerMessage: String(json.CustomerMessage ?? "") };
}

export type StkQueryResult =
  | { state: "pending" }
  | { state: "success"; resultDesc: string }
  | { state: "failed"; resultCode: number; resultDesc: string };

/**
 * Asks Daraja what happened to a push. NOTE: Daraja's query returns no receipt number, so a
 * "success" here is only a hint - we still wait for the callback (which carries the receipt)
 * before granting anything. Failures from the query are definitive and safe to act on.
 */
export async function stkQuery(cfg: MpesaConfig, checkoutRequestId: string): Promise<StkQueryResult> {
  const timestamp = darajaTimestamp();
  const { status, json } = await authedPost(cfg, "/mpesa/stkpushquery/v1/query", {
    BusinessShortCode: cfg.shortcode,
    Password: darajaPassword(cfg.shortcode, cfg.passkey, timestamp),
    Timestamp: timestamp,
    CheckoutRequestID: checkoutRequestId,
  });

  // While the customer has not answered yet Daraja replies with an error body.
  if (json.errorCode === "500.001.1001") return { state: "pending" };
  if (status !== 200 || json.ResultCode === undefined) {
    throw new DarajaError(`STK query failed: ${String(json.errorMessage ?? `HTTP ${status}`)}`, status);
  }
  const code = Number(json.ResultCode);
  const desc = String(json.ResultDesc ?? "");
  if (!Number.isInteger(code)) throw new DarajaError("STK query returned an unreadable result code.");
  return code === 0 ? { state: "success", resultDesc: desc } : { state: "failed", resultCode: code, resultDesc: desc };
}
