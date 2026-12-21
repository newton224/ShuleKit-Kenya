"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminContext, audit } from "@/lib/admin";
import { ICON_OPTIONS } from "@/components/category-icon";
import { slugify } from "@/lib/validation/admin-resource";

const TABLES = { category: "categories", grade: "grades", subject: "subjects" } as const;
const type = z.enum(["category", "grade", "subject"]);
const name = z.string().trim().min(2, "Name is too short").max(80, "Name is too long").refine((v) => !/[<>]/.test(v), "Names cannot contain < or >");

function done(code: string): never {
  revalidatePath("/admin/taxonomy");
  revalidatePath("/resources");
  redirect(`/admin/taxonomy?${code.startsWith("err") ? "error" : "notice"}=${code}`);
}

export async function addTaxonomyItem(formData: FormData): Promise<void> {
  const ctx = await adminContext();
  const t = type.safeParse(formData.get("type"));
  const n = name.safeParse(formData.get("name"));
  if (!t.success || !n.success) done("err_invalid");
  const slug = slugify(n.data);
  if (slug.length < 2) done("err_invalid");
  const table = TABLES[t.data];

  let row: Record<string, unknown> = { name: n.data, slug };
  if (t.data === "grade") {
    const level = z.string().regex(/^[a-z-]+$/).safeParse(formData.get("level"));
    if (!level.success) done("err_invalid");
    const { count } = await ctx.db.from("grades").select("id", { count: "exact", head: true }).eq("level", level.data);
    row = { ...row, level: level.data, sort_order: 1000 + (count ?? 0) };
  } else if (t.data === "category") {
    const { count } = await ctx.db.from("categories").select("id", { count: "exact", head: true });
    const description = z.string().trim().max(200).safeParse(formData.get("description") ?? "");
    const icon = String(formData.get("icon") ?? "other");
    if (!description.success) done("err_invalid");
    row = { ...row, description: description.data, icon: ICON_OPTIONS.some((o) => o.key === icon) ? icon : "other", sort_order: 1000 + (count ?? 0) };
  }
  const { error } = await ctx.db.from(table).insert(row);
  if (error) done(error.code === "23505" ? "err_duplicate" : "err_failed");
  await audit(ctx, `${t.data}.create`, t.data, slug, { name: n.data });
  done("added");
}

export async function renameTaxonomyItem(formData: FormData): Promise<void> {
  const ctx = await adminContext();
  const t = type.safeParse(formData.get("type"));
  const id = z.uuid().safeParse(formData.get("id"));
  const n = name.safeParse(formData.get("name"));
  if (!t.success || !id.success || !n.success) done("err_invalid");
  const patch: Record<string, unknown> = { name: n.data };
  if (t.data === "category" && formData.has("description")) {
    const description = z.string().trim().max(200).safeParse(formData.get("description"));
    if (!description.success) done("err_invalid");
    patch.description = description.data;
  }
  const { error } = await ctx.db.from(TABLES[t.data]).update(patch).eq("id", id.data);
  if (error) done("err_failed");
  await audit(ctx, `${t.data}.rename`, t.data, id.data, { name: n.data });
  done("saved");
}

export async function toggleTaxonomyItem(formData: FormData): Promise<void> {
  const ctx = await adminContext();
  const t = type.safeParse(formData.get("type"));
  const id = z.uuid().safeParse(formData.get("id"));
  const active = formData.get("active") === "true";
  if (!t.success || !id.success) done("err_invalid");
  const { error } = await ctx.db.from(TABLES[t.data]).update({ is_active: active }).eq("id", id.data);
  if (error) done("err_failed");
  await audit(ctx, `${t.data}.${active ? "show" : "hide"}`, t.data, id.data);
  done(active ? "shown" : "hidden");
}
