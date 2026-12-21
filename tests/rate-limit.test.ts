import { beforeEach, describe, expect, it } from "vitest";
import { rateLimit, resetRateLimits } from "@/lib/rate-limit";

describe("rateLimit", () => {
  beforeEach(() => resetRateLimits());

  it("allows up to the limit then blocks", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i += 1) expect(rateLimit("k", 3, 60, t).allowed).toBe(true);
    const blocked = rateLimit("k", 3, 60, t);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("resets after the window", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i += 1) rateLimit("k", 3, 60, t);
    expect(rateLimit("k", 3, 60, t + 61_000).allowed).toBe(true);
  });

  it("tracks keys independently", () => {
    const t = 1_000_000;
    for (let i = 0; i < 3; i += 1) rateLimit("a", 3, 60, t);
    expect(rateLimit("a", 3, 60, t).allowed).toBe(false);
    expect(rateLimit("b", 3, 60, t).allowed).toBe(true);
  });
});
