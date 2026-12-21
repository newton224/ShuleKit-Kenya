import { z } from "zod";

/** Lowercase, hyphenated, ASCII slug from a title. */
export function slugify(input: string): string {
  return input
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");
}

export const FILE_FORMATS = ["pdf", "docx", "doc", "pptx", "xlsx", "zip"] as const;
export type FileFormat = (typeof FILE_FORMATS)[number];

export const FILE_MIME: Record<FileFormat, string[]> = {
  pdf: ["application/pdf"],
  doc: ["application/msword"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
  zip: ["application/zip", "application/x-zip-compressed"],
};
export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const COVER_EXTENSIONS = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;
export const MAX_COVER_BYTES = 5 * 1024 * 1024;

export function extensionOf(filename: string): string {
  const m = /\.([A-Za-z0-9]{1,8})$/.exec(filename.trim());
  return m ? m[1].toLowerCase() : "";
}

export type UploadCheck = { ok: true; ext: string; contentType: string } | { ok: false; error: string };

/** Server-side check of a requested upload (never trust the browser's claim). */
export function checkUpload(kind: "file" | "cover", filename: string, size: number, contentType: string): UploadCheck {
  const ext = extensionOf(filename);
  if (!Number.isFinite(size) || size <= 0) return { ok: false, error: "The file is empty." };
  if (kind === "file") {
    if (!(FILE_FORMATS as readonly string[]).includes(ext)) return { ok: false, error: "Use a PDF, Word, PowerPoint, Excel or ZIP file." };
    if (size > MAX_FILE_BYTES) return { ok: false, error: "Files can be at most 50 MB." };
    const mimes = FILE_MIME[ext as FileFormat];
    const type = mimes.includes(contentType) ? contentType : mimes[0];
    return { ok: true, ext, contentType: type };
  }
  const mime = COVER_EXTENSIONS[ext as keyof typeof COVER_EXTENSIONS];
  if (!mime) return { ok: false, error: "Cover images must be JPG, PNG or WebP." };
  if (size > MAX_COVER_BYTES) return { ok: false, error: "Cover images can be at most 5 MB." };
  return { ok: true, ext: ext === "jpeg" ? "jpg" : ext, contentType: mime };
}

const optionalInt = (min: number, max: number, message: string) =>
  z
    .union([z.literal(""), z.string().trim()])
    .transform((v) => (v === "" ? null : Number(v)))
    .refine((v) => v === null || (Number.isInteger(v) && v >= min && v <= max), message);

export const resourceSchema = z
  .object({
    title: z.string().trim().min(3, "Title must be at least 3 characters").max(200, "Title is too long").refine((v) => !/[<>]/.test(v), "Titles cannot contain < or >"),
    slug: z.string().trim().toLowerCase().max(120, "Slug is too long"),
    description: z.string().trim().min(10, "Describe the resource in at least 10 characters").max(5000, "Description is too long"),
    categoryId: z.uuid("Choose a resource type"),
    gradeId: z.uuid("Choose a grade"),
    subjectId: z.union([z.literal(""), z.uuid()]).transform((v) => (v === "" ? null : v)),
    term: z.enum(["term-1", "term-2", "term-3", "all-terms"], "Choose a term"),
    year: optionalInt(2020, 2100, "Year must be between 2020 and 2100"),
    price: z
      .string()
      .trim()
      .transform((v) => (v === "" ? 0 : Number(v)))
      .refine((v) => Number.isInteger(v) && v >= 0 && v <= 100000, "Price must be a whole number of shillings between 0 and 100,000"),
    compareAtPrice: optionalInt(1, 100000, "The 'was' price must be a whole number of shillings"),
    includes: z
      .string()
      .transform((v) => v.split(/\r?\n/).map((l) => l.trim()).filter(Boolean))
      .refine((l) => l.length <= 12, "List at most 12 items")
      .refine((l) => l.every((x) => x.length <= 120), "Each item must be 120 characters or fewer"),
    curriculumAlignment: z.string().trim().max(200, "Alignment note is too long").transform((v) => v || null),
  })
  .transform((v) => ({ ...v, slug: v.slug || slugify(v.title) }))
  .superRefine((v, ctx) => {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v.slug) || v.slug.length < 3) {
      ctx.addIssue({ code: "custom", path: ["slug"], message: "Slug can use lowercase letters, numbers and single hyphens (min 3 characters)" });
    }
    if (v.compareAtPrice !== null && v.compareAtPrice <= v.price) {
      ctx.addIssue({ code: "custom", path: ["compareAtPrice"], message: "The 'was' price must be higher than the price" });
    }
  });

export type ResourceInput = z.output<typeof resourceSchema>;

const startsWith = (bytes: Uint8Array, sig: number[], offset = 0) => sig.every((b, i) => bytes[offset + i] === b);

/**
 * Checks a file's first bytes match its claimed type, so a renamed executable or HTML page
 * cannot be sold as a "PDF". `bytes` is the first 16 or more bytes of the file.
 */
export function matchesSignature(ext: string, bytes: Uint8Array): boolean {
  switch (ext) {
    case "pdf":
      return startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
    case "docx":
    case "pptx":
    case "xlsx":
    case "zip":
      return startsWith(bytes, [0x50, 0x4b, 0x03, 0x04]); // PK..
    case "doc":
      return startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]); // OLE2
    case "jpg":
    case "jpeg":
      return startsWith(bytes, [0xff, 0xd8, 0xff]);
    case "png":
      return startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    case "webp":
      return startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8);
    default:
      return false;
  }
}
