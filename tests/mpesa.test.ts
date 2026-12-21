import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getMpesaConfig, type MpesaConfig } from "@/lib/mpesa/config";
import { processStkCallback } from "@/lib/mpesa/callback";
import { DarajaError, getAccessToken, resetDarajaTokenCache, stkPush, stkQuery } from "@/lib/mpesa/daraja";
import {
  accountReference,
  buildCallbackUrl,
  darajaPassword,
  darajaTimestamp,
  describeResultCode,
  parseStkCallback,
  safeEqual,
} from "@/lib/mpesa/protocol";

const successBody = {
  Body: {
    stkCallback: {
      MerchantRequestID: "29115-34620561-1",
      CheckoutRequestID: "ws_CO_191220191020363925",
      ResultCode: 0,
      ResultDesc: "The service request is processed successfully.",
      CallbackMetadata: {
        Item: [
          { Name: "Amount", Value: 300 },
          { Name: "MpesaReceiptNumber", Value: "NLJ7RT61SV" },
          { Name: "TransactionDate", Value: 20191219102115 },
          { Name: "PhoneNumber", Value: 254708374149 },
        ],
      },
    },
  },
};

describe("protocol helpers", () => {
  it("formats the timestamp in Kenya time", () => {
    expect(darajaTimestamp(new Date("2026-12-19T08:49:05Z"))).toBe("20261219114905");
    expect(darajaTimestamp(new Date("2026-12-31T22:00:00Z"))).toBe("20270101010000"); // rolls into next day/year
  });
  it("builds the password as base64(shortcode+passkey+timestamp)", () => {
    const pw = darajaPassword("174379", "KEY", "20261219114905");
    expect(Buffer.from(pw, "base64").toString()).toBe("174379KEY20261219114905");
  });
  it("compares secrets safely", () => {
    expect(safeEqual("abc", "abc")).toBe(true);
    expect(safeEqual("abc", "abd")).toBe(false);
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(safeEqual("", "x")).toBe(false);
  });
  it("builds the callback URL with the secret appended once", () => {
    expect(buildCallbackUrl("https://shulekit.co.ke/api/mpesa/callback/", "s3cret")).toBe("https://shulekit.co.ke/api/mpesa/callback/s3cret");
  });
  it("keeps the account reference within Daraja's 12 character limit", () => {
    expect(accountReference("SK-261219-001000")).toBe("SK001000");
    expect(accountReference("SK-261219-001000").length).toBeLessThanOrEqual(12);
  });
  it("explains common result codes in plain language", () => {
    expect(describeResultCode(1032)).toMatch(/cancelled/i);
    expect(describeResultCode(1)).toMatch(/balance/i);
    expect(describeResultCode(2001)).toMatch(/PIN/);
    expect(describeResultCode(99999)).toMatch(/not completed/i);
  });
});

describe("parseStkCallback", () => {
  it("parses a successful callback", () => {
    expect(parseStkCallback(successBody)).toEqual({
      checkoutRequestId: "ws_CO_191220191020363925",
      merchantRequestId: "29115-34620561-1",
      resultCode: 0,
      resultDesc: "The service request is processed successfully.",
      amount: 300,
      receipt: "NLJ7RT61SV",
      phone: "254708374149",
    });
  });
  it("parses a cancelled callback that has no metadata", () => {
    const parsed = parseStkCallback({ Body: { stkCallback: { CheckoutRequestID: "ws_CO_1", MerchantRequestID: "m", ResultCode: 1032, ResultDesc: "Request cancelled by user" } } });
    expect(parsed).toMatchObject({ resultCode: 1032, amount: null, receipt: null });
  });
  it("accepts a numeric string result code", () => {
    expect(parseStkCallback({ Body: { stkCallback: { CheckoutRequestID: "x", ResultCode: "1032" } } })?.resultCode).toBe(1032);
  });
  it.each([null, undefined, "x", 5, [], {}, { Body: {} }, { Body: { stkCallback: {} } }, { Body: { stkCallback: { CheckoutRequestID: "", ResultCode: 0 } } }, { Body: { stkCallback: { CheckoutRequestID: "a", ResultCode: "abc" } } }, { Body: { stkCallback: { CheckoutRequestID: "a", ResultCode: 1.5 } } }, { Body: { stkCallback: { CheckoutRequestID: "a".repeat(101), ResultCode: 0 } } }])(
    "rejects malformed input %#",
    (input) => {
      expect(parseStkCallback(input)).toBeNull();
    },
  );
  it("drops receipts that do not look like M-Pesa receipts", () => {
    const body = structuredClone(successBody);
    body.Body.stkCallback.CallbackMetadata.Item[1].Value = "<script>alert(1)</script>";
    expect(parseStkCallback(body)?.receipt).toBeNull();
  });
});

describe("processStkCallback", () => {
  it("passes the parsed values and the raw payload to the settle function", async () => {
    const settle = vi.fn().mockResolvedValue("success");
    const res = await processStkCallback(successBody, settle);
    expect(res).toMatchObject({ status: 200, body: { ResultCode: 0 }, outcome: "success" });
    expect(settle).toHaveBeenCalledWith({
      checkoutRequestId: "ws_CO_191220191020363925",
      resultCode: 0,
      resultDesc: "The service request is processed successfully.",
      amount: 300,
      receipt: "NLJ7RT61SV",
      payload: successBody,
    });
  });
  it("rejects malformed bodies without touching the database", async () => {
    const settle = vi.fn();
    expect((await processStkCallback({ hello: "world" }, settle)).status).toBe(400);
    expect(settle).not.toHaveBeenCalled();
  });
});

describe("getMpesaConfig", () => {
  const good = {
    MPESA_ENV: "sandbox",
    MPESA_CONSUMER_KEY: "k",
    MPESA_CONSUMER_SECRET: "s",
    MPESA_SHORTCODE: "174379",
    MPESA_PASSKEY: "p",
    MPESA_CALLBACK_URL: "https://example.com/api/mpesa/callback",
    MPESA_CALLBACK_SECRET: "a".repeat(32),
  } as unknown as NodeJS.ProcessEnv;

  it("accepts a complete sandbox configuration", () => {
    const r = getMpesaConfig(good);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.config.baseUrl).toBe("https://sandbox.safaricom.co.ke");
      expect(r.config.callbackUrl).toBe(`https://example.com/api/mpesa/callback/${"a".repeat(32)}`);
      expect(r.config.transactionType).toBe("CustomerPayBillOnline");
      expect(r.config.partyB).toBe("174379");
    }
  });
  it("uses the live API for production", () => {
    const r = getMpesaConfig({ ...good, MPESA_ENV: "production" } as unknown as NodeJS.ProcessEnv);
    expect(r.ok && r.config.baseUrl).toBe("https://api.safaricom.co.ke");
  });
  it("reports every missing variable and never claims to be configured", () => {
    const r = getMpesaConfig({} as NodeJS.ProcessEnv);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.missing).toEqual(expect.arrayContaining(["MPESA_CONSUMER_KEY", "MPESA_CONSUMER_SECRET", "MPESA_SHORTCODE", "MPESA_PASSKEY", "MPESA_CALLBACK_URL", "MPESA_CALLBACK_SECRET"]));
  });
  it("rejects an http:// callback URL, a weak secret and an unknown mode", () => {
    expect(getMpesaConfig({ ...good, MPESA_CALLBACK_URL: "http://example.com/cb" } as unknown as NodeJS.ProcessEnv).ok).toBe(false);
    expect(getMpesaConfig({ ...good, MPESA_CALLBACK_SECRET: "short" } as unknown as NodeJS.ProcessEnv).ok).toBe(false);
    expect(getMpesaConfig({ ...good, MPESA_ENV: "live" } as unknown as NodeJS.ProcessEnv).ok).toBe(false);
  });
  it("requires a Till number for Buy Goods", () => {
    expect(getMpesaConfig({ ...good, MPESA_TRANSACTION_TYPE: "CustomerBuyGoodsOnline" } as unknown as NodeJS.ProcessEnv).ok).toBe(false);
    const r = getMpesaConfig({ ...good, MPESA_TRANSACTION_TYPE: "CustomerBuyGoodsOnline", MPESA_PARTY_B: "123456" } as unknown as NodeJS.ProcessEnv);
    expect(r.ok && r.config.partyB).toBe("123456");
  });
});

describe("Daraja client (mocked network)", () => {
  const cfg: MpesaConfig = {
    env: "sandbox",
    baseUrl: "https://sandbox.safaricom.co.ke",
    consumerKey: "key",
    consumerSecret: "secret",
    shortcode: "174379",
    passkey: "pass",
    callbackUrl: "https://example.com/cb/abc",
    callbackSecret: "abc",
    transactionType: "CustomerPayBillOnline",
    partyB: "174379",
  };
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    resetDarajaTokenCache();
    fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("fetches a token with Basic auth and caches it", async () => {
    fetchMock.mockResolvedValue(json(200, { access_token: "tok", expires_in: "3599" }));
    expect(await getAccessToken(cfg)).toBe("tok");
    expect(await getAccessToken(cfg)).toBe("tok");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials");
    expect(init.headers.Authorization).toBe(`Basic ${Buffer.from("key:secret").toString("base64")}`);
  });
  it("explains bad credentials without leaking them", async () => {
    fetchMock.mockResolvedValue(json(400, { errorMessage: "Bad Request" }));
    const err = await getAccessToken(cfg).catch((e) => e);
    expect(err).toBeInstanceOf(DarajaError);
    expect(err.message).not.toContain("secret");
  });
  it("sends a correct STK push and returns the request ids", async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { access_token: "tok", expires_in: "3599" }))
      .mockResolvedValueOnce(json(200, { MerchantRequestID: "mr1", CheckoutRequestID: "ws_CO_1", ResponseCode: "0", CustomerMessage: "Success. Request accepted for processing" }));
    const res = await stkPush(cfg, { amount: 300, phone: "254712345678", accountReference: "SK001000", description: "ShuleKit" });
    expect(res).toEqual({ merchantRequestId: "mr1", checkoutRequestId: "ws_CO_1", customerMessage: "Success. Request accepted for processing" });
    const [url, init] = fetchMock.mock.calls[1];
    expect(url).toBe("https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest");
    expect(init.headers.Authorization).toBe("Bearer tok");
    const sent = JSON.parse(init.body);
    expect(sent).toMatchObject({
      BusinessShortCode: "174379",
      TransactionType: "CustomerPayBillOnline",
      Amount: 300,
      PartyA: "254712345678",
      PartyB: "174379",
      PhoneNumber: "254712345678",
      CallBackURL: "https://example.com/cb/abc",
      AccountReference: "SK001000",
    });
    expect(Buffer.from(sent.Password, "base64").toString()).toBe(`174379pass${sent.Timestamp}`);
    expect(sent.Timestamp).toMatch(/^\d{14}$/);
  });
  it("treats a non-zero ResponseCode as a failure", async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { access_token: "tok", expires_in: "3599" }))
      .mockResolvedValueOnce(json(200, { ResponseCode: "1", ResponseDescription: "Rejected", CheckoutRequestID: "x" }));
    await expect(stkPush(cfg, { amount: 1, phone: "254712345678", accountReference: "a", description: "b" })).rejects.toBeInstanceOf(DarajaError);
  });
  it("refreshes the token once when Daraja answers 401", async () => {
    fetchMock
      .mockResolvedValueOnce(json(200, { access_token: "old", expires_in: "3599" }))
      .mockResolvedValueOnce(json(401, { errorMessage: "Invalid Access Token" }))
      .mockResolvedValueOnce(json(200, { access_token: "new", expires_in: "3599" }))
      .mockResolvedValueOnce(json(200, { MerchantRequestID: "m", CheckoutRequestID: "ws_CO_2", ResponseCode: "0" }));
    const res = await stkPush(cfg, { amount: 1, phone: "254712345678", accountReference: "a", description: "b" });
    expect(res.checkoutRequestId).toBe("ws_CO_2");
    expect(fetchMock.mock.calls[3][1].headers.Authorization).toBe("Bearer new");
  });
  it("wraps network failures", async () => {
    fetchMock.mockRejectedValue(new Error("ECONNRESET"));
    await expect(getAccessToken(cfg)).rejects.toThrow(/Could not reach Daraja/);
  });

  describe("stkQuery", () => {
    const withToken = (...responses: Response[]) => {
      fetchMock.mockResolvedValueOnce(json(200, { access_token: "tok", expires_in: "3599" }));
      responses.forEach((r) => fetchMock.mockResolvedValueOnce(r));
    };
    it("reports pending while the customer has not answered", async () => {
      withToken(json(500, { errorCode: "500.001.1001", errorMessage: "The transaction is being processed" }));
      expect(await stkQuery(cfg, "ws_CO_1")).toEqual({ state: "pending" });
    });
    it("reports a cancelled prompt as a definitive failure", async () => {
      withToken(json(200, { ResponseCode: "0", ResultCode: "1032", ResultDesc: "Request cancelled by user" }));
      expect(await stkQuery(cfg, "ws_CO_1")).toEqual({ state: "failed", resultCode: 1032, resultDesc: "Request cancelled by user" });
    });
    it("reports success as a hint only (no receipt is available from a query)", async () => {
      withToken(json(200, { ResponseCode: "0", ResultCode: "0", ResultDesc: "processed" }));
      expect(await stkQuery(cfg, "ws_CO_1")).toEqual({ state: "success", resultDesc: "processed" });
    });
    it("throws on an unreadable response", async () => {
      withToken(json(200, { nothing: true }));
      await expect(stkQuery(cfg, "ws_CO_1")).rejects.toBeInstanceOf(DarajaError);
    });
  });
});
