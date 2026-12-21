"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminContext, audit } from "@/lib/admin";
import type { ActionState } from "@/lib/action-state";
import { FILE_FORMATS, MAX_COVER_BYTES, MAX_FILE_BYTES, checkUpload, extensionOf, matchesSignature, resourceSchema } from "@/lib/validation/admin-resource";

const idSchema = z.uuid();

function revalidatePublic(slug?: string | null) {
  revalidatePath("/");
  revalidatePath("/resources");
  if (slug) revalidatePath(`/resources/${slug}`);
}

/** Create or update a resource's details (files are uploaded separately). */
export async function saveResource(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  const raw = Object.fromEntries([...formData.entries()].filter(([, v]) => typeof v === "string")) as Record<string, string>;
  const id = raw.id ? raw.id : null;
  if (id && !idSchema.safeParse(id).success) return { error: "Invalid resource." };

  const parsed = resourceSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const issue of parsed.error.issues) (fieldErrors[String(issue.path[0] ?? "form")] ??= []).push(issue.message);
    return { error: "Please fix the highlighted fields.", fieldErrors, values: raw };
  }
  const v = parsed.data;
  const row = {
    title: v.title, slug: v.slug, description: v.description, category_id: v.categoryId, grade_id: v.gradeId, subject_id: v.subjectId,
    term: v.term, year: v.year, price: v.price, compare_at_price: v.compareAtPrice, includes: v.includes, curriculum_alignment: v.curriculumAlignment,
  };

  const result = id
    ? await ctx.db.from("resources").update(row).eq("id", id).select("id,slug").maybeSingle()
    : await ctx.db.from("resources").insert({ ...row, status: "draft", created_by: ctx.adminId }).select("id,slug").maybeSingle();

  if (result.error || !result.data) {
    if (result.error?.code === "23505") return { error: "Please fix the highlighted fields.", fieldErrors: { slug: ["Another resource already uses this slug. Change the slug."] }, values: raw };
    console.error("[admin] save resource failed:", result.error?.message);
    return { error: "We could not save this resource. Check the details and try again.", values: raw };
  }
  await audit(ctx, id ? "resource.update" : "resource.create", "resource", result.data.id as string, { title: v.title, price: v.price });
  revalidatePublic(result.data.slug as string);
  revalidatePath("/admin/resources");
  if (!id) redirect(`/admin/resources/${result.data.id}?notice=created`);
  return { ok: true, message: "Saved." };
}

const statusSchema = z.object({ id: z.uuid(), status: z.enum(["published", "unpublished", "draft"]) });

export async function setResourceStatus(formData: FormData): Promise<void> {
  const ctx = await adminContext();
  const parsed = statusSchema.safeParse({ id: formData.get("id"), status: formData.get("status") });
  if (!parsed.success) redirect("/admin/resources");
  const { id, status } = parsed.data;

  const { data, error } = await ctx.db.from("resources").update({ status }).eq("id", id).select("slug").maybeSingle();
  if (error || !data) {
    // 23514 = the "cannot publish without a file" rule in the database.
    redirect(`/admin/resources/${id}?error=${error?.code === "23514" ? "needs_file" : "status_failed"}`);
  }
  await audit(ctx, `resource.${status}`, "resource", id);
  revalidatePublic(data.slug as string);
  revalidatePath("/admin/resources");
  redirect(`/admin/resources/${id}?notice=${status}`);
}

export async function deleteResource(formData: FormData): Promise<void> {
  const ctx = await adminContext();
  const id = idSchema.safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/resources");

  const { data: res } = await ctx.db.from("resources").select("id,slug,title,storage_path,cover_image,status").eq("id", id.data).maybeSingle();
  if (!res) redirect("/admin/resources");
  if (res.status === "published") redirect(`/admin/resources/${id.data}?error=unpublish_first`);

  const { error } = await ctx.db.from("resources").delete().eq("id", id.data);
  if (error) {
    // 23503: it has orders or purchases, so financial history must be kept. Unpublish instead.
    redirect(`/admin/resources/${id.data}?error=${error.code === "23503" ? "has_sales" : "delete_failed"}`);
  }
  if (res.storage_path) await ctx.db.storage.from("resources").remove([res.storage_path as string]);
  if (res.cover_image) await ctx.db.storage.from("covers").remove([res.cover_image as string]);
  await audit(ctx, "resource.delete", "resource", id.data, { title: res.title });
  revalidatePublic(res.slug as string);
  revalidatePath("/admin/resources");
  redirect("/admin/resources?notice=deleted");
}

// ---------------------------------------------------------------------------
// Uploads go browser -> Supabase Storage directly (so large files never pass through the
// Next.js server). The server decides WHAT may be uploaded and WHERE by issuing a signed
// upload token for one exact path, then verifies the result afterwards.
// ---------------------------------------------------------------------------
const uploadRequest = z.object({
  resourceId: z.uuid(),
  kind: z.enum(["file", "cover"]),
  filename: z.string().min(1).max(200),
  size: z.number().int().positive(),
  contentType: z.string().max(150),
});

export type UploadTicket = { ok: true; path: string; token: string; bucket: string; contentType: string } | { ok: false; error: string };

export async function createUploadTicket(input: z.input<typeof uploadRequest>): Promise<UploadTicket> {
  const ctx = await adminContext();
  const parsed = uploadRequest.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid upload request." };
  const { resourceId, kind, filename, size, contentType } = parsed.data;

  const check = checkUpload(kind, filename, size, contentType);
  if (!check.ok) return check;

  const { data: res } = await ctx.db.from("resources").select("id").eq("id", resourceId).maybeSingle();
  if (!res) return { ok: false, error: "Save the resource details first, then upload files." };

  const bucket = kind === "file" ? "resources" : "covers";
  const path = `${resourceId}/${randomUUID()}.${check.ext}`;
  const { data, error } = await ctx.db.storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[admin] signed upload failed:", error?.message);
    return { ok: false, error: "Could not start the upload. Check the storage setup." };
  }
  return { ok: true, path, token: data.token, bucket, contentType: check.contentType };
}

const finalizeRequest = z.object({
  resourceId: z.uuid(),
  kind: z.enum(["file", "cover"]),
  path: z.string().max(300),
  sha256: z.string().regex(/^[a-f0-9]{64}$/).optional(),
});

export type FinalizeResult = { ok: true; message: string } | { ok: false; error: string };

export async function finalizeUpload(input: z.input<typeof finalizeRequest>): Promise<FinalizeResult> {
  const ctx = await adminContext();
  const parsed = finalizeRequest.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Invalid request." };
  const { resourceId, kind, path, sha256 } = parsed.data;
  if (!path.startsWith(`${resourceId}/`) || path.includes("..") || path.split("/").length !== 2) return { ok: false, error: "Invalid upload path." };
  const bucket = kind === "file" ? "resources" : "covers";
  const storage = ctx.db.storage.from(bucket);
  const discard = async () => void (await storage.remove([path]));

  const name = path.split("/")[1];
  const ext = extensionOf(name);
  const { data: listing } = await storage.list(resourceId, { search: name, limit: 5 });
  const object = listing?.find((o) => o.name === name);
  const size = Number((object?.metadata as { size?: number } | null)?.size ?? 0);
  if (!object || size <= 0) return { ok: false, error: "The upload did not complete. Please try again." };
  if (size > (kind === "file" ? MAX_FILE_BYTES : MAX_COVER_BYTES)) {
    await discard();
    return { ok: false, error: "That file is too large." };
  }

  // Check the real file header: a renamed program or web page is refused.
  const { data: signed } = await storage.createSignedUrl(path, 60);
  let head: Uint8Array | null = null;
  if (signed?.signedUrl) {
    try {
      const res = await fetch(signed.signedUrl, { headers: { Range: "bytes=0-15" }, cache: "no-store", signal: AbortSignal.timeout(15_000) });
      if (res.ok || res.status === 206) head = new Uint8Array(await res.arrayBuffer()).slice(0, 16);
    } catch {
      head = null;
    }
  }
  if (!head) {
    await discard();
    return { ok: false, error: "We could not verify the uploaded file. Please try again." };
  }
  if (!matchesSignature(ext, head)) {
    await discard();
    return { ok: false, error: `This file is not a real .${ext.toUpperCase()} file. It was rejected.` };
  }

  const { data: current } = await ctx.db.from("resources").select("slug,storage_path,cover_image").eq("id", resourceId).maybeSingle();
  if (!current) {
    await discard();
    return { ok: false, error: "Resource not found." };
  }

  if (kind === "cover") {
    const { error } = await ctx.db.from("resources").update({ cover_image: path }).eq("id", resourceId);
    if (error) {
      await discard();
      return { ok: false, error: "Could not attach the cover." };
    }
    if (current.cover_image) await ctx.db.storage.from("covers").remove([current.cover_image as string]);
    await audit(ctx, "resource.cover", "resource", resourceId);
    revalidatePublic(current.slug as string);
    return { ok: true, message: "Cover updated." };
  }

  if (!(FILE_FORMATS as readonly string[]).includes(ext)) {
    await discard();
    return { ok: false, error: "Unsupported file type." };
  }
  if (sha256) {
    const { data: dup } = await ctx.db.from("resources").select("title").eq("file_hash", sha256).neq("id", resourceId).limit(1).maybeSingle();
    if (dup) {
      await discard();
      return { ok: false, error: `This exact file is already uploaded as “${dup.title as string}”. Duplicate rejected.` };
    }
  }
  const { error } = await ctx.db.from("resources").update({ storage_path: path, file_size: size, file_hash: sha256 ?? null, file_format: ext }).eq("id", resourceId);
  if (error) {
    await discard();
    return { ok: false, error: error.code === "23505" ? "This exact file is already used by another resource." : "Could not attach the file." };
  }
  if (current.storage_path && current.storage_path !== path) await ctx.db.storage.from("resources").remove([current.storage_path as string]);
  await audit(ctx, "resource.file", "resource", resourceId, { size, ext });
  revalidatePublic(current.slug as string);
  return { ok: true, message: "File uploaded and verified." };
}
