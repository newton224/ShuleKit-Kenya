import { buildCallbackUrl } from "@/lib/mpesa/protocol";

export type MpesaConfig = {
  env: "sandbox" | "production";
  baseUrl: string;
  consumerKey: string;
  consumerSecret: string;
  shortcode: string;
  passkey: string;
  callbackUrl: string;
  callbackSecret: string;
  /** CustomerPayBillOnline for a Paybill, CustomerBuyGoodsOnline for a Till number. */
  transactionType: "CustomerPayBillOnline" | "CustomerBuyGoodsOnline";
  /** The shortcode receiving the money (the Till number for Buy Goods; the Paybill otherwise). */
  partyB: string;
};

export type MpesaConfigResult = { ok: true; config: MpesaConfig } | { ok: false; missing: string[] };

const BASE_URLS = { sandbox: "https://sandbox.safaricom.co.ke", production: "https://api.safaricom.co.ke" } as const;

/** Reads and validates the Daraja settings. Never throws; reports which variables are missing or invalid. */
export function getMpesaConfig(env: NodeJS.ProcessEnv = process.env): MpesaConfigResult {
  const missing: string[] = [];
  const need = (name: string) => {
    const value = env[name]?.trim();
    if (!value) missing.push(name);
    return value ?? "";
  };

  const mode = (env.MPESA_ENV ?? "sandbox").trim();
  if (mode !== "sandbox" && mode !== "production") missing.push("MPESA_ENV (must be 'sandbox' or 'production')");

  const consumerKey = need("MPESA_CONSUMER_KEY");
  const consumerSecret = need("MPESA_CONSUMER_SECRET");
  const shortcode = need("MPESA_SHORTCODE");
  const passkey = need("MPESA_PASSKEY");
  const callbackBase = need("MPESA_CALLBACK_URL");
  const callbackSecret = need("MPESA_CALLBACK_SECRET");

  if (shortcode && !/^\d{5,7}$/.test(shortcode)) missing.push("MPESA_SHORTCODE (5-7 digits)");
  if (callbackBase && !/^https:\/\//i.test(callbackBase)) missing.push("MPESA_CALLBACK_URL (must be a public https:// URL)");
  if (callbackSecret && !/^[A-Za-z0-9_-]{24,}$/.test(callbackSecret)) {
    missing.push("MPESA_CALLBACK_SECRET (at least 24 letters, digits, - or _)");
  }

  const transactionType = env.MPESA_TRANSACTION_TYPE?.trim() === "CustomerBuyGoodsOnline" ? "CustomerBuyGoodsOnline" : "CustomerPayBillOnline";
  const partyB = env.MPESA_PARTY_B?.trim() || shortcode;
  if (transactionType === "CustomerBuyGoodsOnline" && !env.MPESA_PARTY_B?.trim()) missing.push("MPESA_PARTY_B (your Till number, for Buy Goods)");

  if (missing.length) return { ok: false, missing };
  return {
    ok: true,
    config: {
      env: mode as "sandbox" | "production",
      baseUrl: BASE_URLS[mode as "sandbox" | "production"],
      consumerKey,
      consumerSecret,
      shortcode,
      passkey,
      callbackUrl: buildCallbackUrl(callbackBase, callbackSecret),
      callbackSecret,
      transactionType,
      partyB,
    },
  };
}
