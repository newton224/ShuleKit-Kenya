import { describe, expect, it } from "vitest";
import { checkUpload, extensionOf, matchesSignature, resourceSchema, slugify } from "@/lib/validation/admin-resource";

const uuid = "00000000-0000-4000-8000-000000000001";
const valid = {
  title: "Grade 3 Environmental Activities Term 1 Lesson Plans",
  slug: "",
  description: "Complete weekly lesson plans aligned to the CBC.",
  categoryId: uuid,
  gradeId: uuid,
  subjectId: "",
  term: "term-1",
  year: "2026",
  price: "250",
  compareAtPrice: "",
  includes: "Weekly plans\n\nAssessment rubrics  \n",
  curriculumAlignment: "",
};

describe("slugify", () => {
  it.each([
    ["Grade 3: Maths & Science!", "grade-3-maths-and-science"],
    ["  Écoles   Kenyanes ", "ecoles-kenyanes"],
    ["---", ""],
    ["A".repeat(200), "a".repeat(120)],
  ])("%s -> %s", (input, out) => expect(slugify(input)).toBe(out));
});

describe("resourceSchema", () => {
  it("accepts a valid resource and fills in the slug, price and lists", () => {
    const r = resourceSchema.parse(valid);
    expect(r.slug).toBe("grade-3-environmental-activities-term-1-lesson-plans");
    expect(r.price).toBe(250);
    expect(r.year).toBe(2026);
    expect(r.subjectId).toBeNull();
    expect(r.compareAtPrice).toBeNull();
    expect(r.includes).toEqual(["Weekly plans", "Assessment rubrics"]);
    expect(r.curriculumAlignment).toBeNull();
  });
  it("treats an empty price as free", () => expect(resourceSchema.parse({ ...valid, price: "" }).price).toBe(0));
  it.each([
    ["negative price", { price: "-5" }],
    ["decimal price", { price: "10.5" }],
    ["text price", { price: "abc" }],
    ["price over limit", { price: "100001" }],
    ["short title", { title: "ab" }],
    ["html in title", { title: "Hello <script>" }],
    ["short description", { description: "short" }],
    ["bad category id", { categoryId: "nope" }],
    ["bad term", { term: "term-9" }],
    ["year out of range", { year: "1999" }],
    ["was price not higher", { price: "100", compareAtPrice: "100" }],
    ["bad slug", { slug: "Bad Slug!" }],
    ["too many list items", { includes: Array.from({ length: 13 }, (_, i) => `item ${i}`).join("\n") }],
  ])("rejects %s", (_name, patch) => {
    expect(resourceSchema.safeParse({ ...valid, ...patch }).success).toBe(false);
  });
  it("accepts a higher 'was' price", () => {
    expect(resourceSchema.parse({ ...valid, price: "100", compareAtPrice: "150" }).compareAtPrice).toBe(150);
  });
});

describe("checkUpload", () => {
  it("accepts allowed documents and normalises the content type", () => {
    expect(checkUpload("file", "Plans.PDF", 1000, "application/octet-stream")).toEqual({ ok: true, ext: "pdf", contentType: "application/pdf" });
    expect(checkUpload("file", "deck.pptx", 1000, "").ok).toBe(true);
  });
  it.each(["virus.exe", "script.js", "page.html", "noextension", "archive.tar.gz", "photo.png"])("rejects file %s", (name) => {
    expect(checkUpload("file", name, 1000, "application/pdf").ok).toBe(false);
  });
  it("enforces size limits and rejects empty files", () => {
    expect(checkUpload("file", "a.pdf", 51 * 1024 * 1024, "application/pdf").ok).toBe(false);
    expect(checkUpload("file", "a.pdf", 0, "application/pdf").ok).toBe(false);
    expect(checkUpload("cover", "a.png", 6 * 1024 * 1024, "image/png").ok).toBe(false);
  });
  it("accepts image covers only", () => {
    expect(checkUpload("cover", "c.JPEG", 1000, "image/jpeg")).toEqual({ ok: true, ext: "jpg", contentType: "image/jpeg" });
    expect(checkUpload("cover", "c.svg", 1000, "image/svg+xml").ok).toBe(false);
    expect(checkUpload("cover", "c.pdf", 1000, "application/pdf").ok).toBe(false);
  });
  it("reads extensions", () => {
    expect(extensionOf("a.b.PDF")).toBe("pdf");
    expect(extensionOf("none")).toBe("");
  });
});

describe("matchesSignature", () => {
  const b = (...n: number[]) => Uint8Array.from([...n, ...new Array(16).fill(0)]);
  it("accepts genuine signatures", () => {
    expect(matchesSignature("pdf", Uint8Array.from(Buffer.from("%PDF-1.7\n")))).toBe(true);
    expect(matchesSignature("docx", b(0x50, 0x4b, 0x03, 0x04))).toBe(true);
    expect(matchesSignature("zip", b(0x50, 0x4b, 0x03, 0x04))).toBe(true);
    expect(matchesSignature("doc", b(0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1))).toBe(true);
    expect(matchesSignature("jpg", b(0xff, 0xd8, 0xff, 0xe0))).toBe(true);
    expect(matchesSignature("png", b(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe(true);
    expect(matchesSignature("webp", Uint8Array.from(Buffer.from("RIFF\0\0\0\0WEBPVP8 ")))).toBe(true);
  });
  it("rejects disguised files", () => {
    expect(matchesSignature("pdf", Uint8Array.from(Buffer.from("<html><script>")))).toBe(false);
    expect(matchesSignature("pdf", Uint8Array.from(Buffer.from("MZ\x90\x00")))).toBe(false); // Windows executable
    expect(matchesSignature("png", b(0xff, 0xd8, 0xff))).toBe(false);
    expect(matchesSignature("pdf", new Uint8Array(0))).toBe(false);
    expect(matchesSignature("exe", b(0x4d, 0x5a))).toBe(false);
  });
});
