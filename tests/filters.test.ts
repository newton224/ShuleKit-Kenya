import { describe, expect, it } from "vitest";
import { filtersToQuery, hasActiveFilters, parseFilters } from "@/lib/resource-filters";
import { formatFileSize, formatKsh, jsonLd } from "@/lib/format";

describe("parseFilters", () => {
  it("returns safe defaults", () => {
    const f = parseFilters({});
    expect(f).toMatchObject({ sort: "newest", page: 1 });
    expect(hasActiveFilters(f)).toBe(false);
  });

  it("parses valid values", () => {
    const f = parseFilters({ q: " maths ", grade: "grade-6", category: "lesson-plans", price: "free", min: "10", max: "500", sort: "price-asc", page: "3" });
    expect(f).toMatchObject({ q: "maths", grade: "grade-6", category: "lesson-plans", price: "free", min: 10, max: 500, sort: "price-asc", page: 3 });
  });

  it("drops malicious or invalid values instead of passing them on", () => {
    const f = parseFilters({
      grade: "grade-6' or 1=1--",
      category: "a".repeat(200),
      price: "all",
      min: "-5",
      max: "1e9",
      sort: "drop table",
      page: "-1",
    });
    expect(f.grade).toBeUndefined();
    expect(f.category).toBeUndefined();
    expect(f.price).toBeUndefined();
    expect(f.min).toBeUndefined();
    expect(f.max).toBeUndefined();
    expect(f.sort).toBe("newest");
    expect(f.page).toBe(1);
  });

  it("limits search length and ignores arrays beyond the first value", () => {
    expect(parseFilters({ q: "x".repeat(500) }).q).toHaveLength(100);
    expect(parseFilters({ grade: ["grade-1", "grade-2"] }).grade).toBe("grade-1");
  });
});

describe("filtersToQuery", () => {
  it("omits defaults and applies overrides", () => {
    const f = parseFilters({ category: "notes", sort: "newest", page: "2" });
    expect(filtersToQuery(f)).toBe("?category=notes&page=2");
    expect(filtersToQuery(f, { page: 1 })).toBe("?category=notes");
    expect(filtersToQuery(parseFilters({}))).toBe("");
  });
});

describe("formatting", () => {
  it("formats prices in KSh and free items", () => {
    expect(formatKsh(0)).toBe("Free");
    expect(formatKsh(50)).toBe("KSh 50");
    expect(formatKsh(1250)).toBe("KSh 1,250");
  });
  it("formats file sizes", () => {
    expect(formatFileSize(null)).toBe("—");
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(1536)).toBe("1.5 KB");
    expect(formatFileSize(5 * 1024 * 1024)).toBe("5.0 MB");
  });
  it("escapes < in JSON-LD so it cannot break out of a script tag", () => {
    expect(jsonLd({ a: "</script><script>alert(1)" })).not.toContain("</script>");
  });
});
