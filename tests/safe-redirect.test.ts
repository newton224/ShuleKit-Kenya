import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/safe-redirect";

describe("safeNextPath (open-redirect protection)", () => {
  it("allows normal same-site paths", () => {
    expect(safeNextPath("/dashboard/purchases")).toBe("/dashboard/purchases");
    expect(safeNextPath("/resources/grade-6-maths?x=1#top")).toBe("/resources/grade-6-maths?x=1#top");
  });

  it("falls back for missing values", () => {
    expect(safeNextPath(undefined)).toBe("/dashboard");
    expect(safeNextPath(null)).toBe("/dashboard");
    expect(safeNextPath("")).toBe("/dashboard");
    expect(safeNextPath("", "/")).toBe("/");
  });

  it.each([
    "https://evil.com",
    "http://evil.com/x",
    "//evil.com",
    "///evil.com",
    "/\\evil.com",
    "\\\\evil.com",
    "javascript:alert(1)",
    "evil.com",
    "/ok\nSet-Cookie: x=1",
    "/ok\\..\\evil",
    "/" + "a".repeat(400),
  ])("rejects %j", (value) => {
    expect(safeNextPath(value)).toBe("/dashboard");
  });
});
