import { describe, expect, it } from "vitest";
import { normalizeKenyanPhone } from "@/lib/phone";

describe("normalizeKenyanPhone", () => {
  it.each([
    ["0712345678", "254712345678"],
    ["0712 345 678", "254712345678"],
    ["+254712345678", "254712345678"],
    ["254712345678", "254712345678"],
    ["712345678", "254712345678"],
    ["0112345678", "254112345678"],
    ["(0712) 345-678", "254712345678"],
  ])("normalises %s", (input, expected) => {
    expect(normalizeKenyanPhone(input)).toBe(expected);
  });

  it.each(["", "abc", "071234567", "07123456789", "0212345678", "+255712345678", "254 7123", "0712345678; drop table"])(
    "rejects %j",
    (input) => {
      expect(normalizeKenyanPhone(input)).toBeNull();
    },
  );
});
