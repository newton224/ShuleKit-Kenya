import { describe, expect, it } from "vitest";
import { nairobiToday, parseRange, rangeInstants } from "@/lib/admin/report-range";

const now = new Date("2026-12-19T22:30:00Z"); // already 20 Dec in Nairobi

describe("report ranges", () => {
  it("uses Kenya's calendar day", () => expect(nairobiToday(now)).toBe("2026-12-20"));
  it("defaults to the last 30 days", () => expect(parseRange(undefined, undefined, now)).toEqual({ from: "2026-11-21", to: "2026-12-20" }));
  it("accepts a valid range", () => expect(parseRange("2026-01-01", "2026-01-31", now)).toEqual({ from: "2026-01-01", to: "2026-01-31" }));
  it("swaps a reversed range", () => expect(parseRange("2026-02-10", "2026-02-01", now)).toEqual({ from: "2026-02-01", to: "2026-02-10" }));
  it("ignores garbage and impossible dates", () => {
    expect(parseRange("nope", "2026-13-45", now)).toEqual({ from: "2026-11-21", to: "2026-12-20" });
    expect(parseRange("2026-02-30", undefined, now).from).toBe("2026-11-21");
  });
  it("caps very long ranges at a year", () => expect(parseRange("2000-01-01", "2026-12-20", now).from).toBe("2025-12-20"));
  it("builds Kenya-offset instants", () => expect(rangeInstants({ from: "2026-01-01", to: "2026-01-02" })).toEqual({ start: "2026-01-01T00:00:00+03:00", end: "2026-01-02T23:59:59.999+03:00" }));
});
