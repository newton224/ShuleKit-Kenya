"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminContext, audit } from "@/lib/admin";
import type { ActionState } from "@/lib/action-state";

const schema = z.object({
  downloadLimit: z.string().trim().transform(Number).refine((n) => Number.isInteger(n) && n >= 0 && n <= 100, "Download limit must be a whole number from 0 to 100 (0 means unlimited)"),
  urlTtl: z.string().trim().transform(Number).refine((n) => Number.isInteger(n) && n >= 15 && n <= 600, "Link lifetime must be between 15 and 600 seconds"),
});

export async function saveSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const ctx = await adminContext();
  const parsed = schema.safeParse({ downloadLimit: formData.get("downloadLimit"), urlTtl: formData.get("urlTtl") });
  if (!parsed.success) {
    const fieldErrors: Record<string, string[]> = {};
    for (const i of parsed.error.issues) (fieldErrors[String(i.path[0])] ??= []).push(i.message);
    return { error: "Please fix the highlighted fields.", fieldErrors };
  }
  const { error } = await ctx.db.from("app_settings").upsert([
    { key: "download_limit_per_purchase", value: parsed.data.downloadLimit, description: "Maximum downloads allowed per purchased resource (0 = unlimited)." },
    { key: "signed_url_ttl_seconds", value: parsed.data.urlTtl, description: "Lifetime of a signed download link, in seconds." },
  ]);
  if (error) {
    console.error("[admin] settings failed:", error.message);
    return { error: "Could not save settings." };
  }
  await audit(ctx, "settings.update", "settings", null, parsed.data);
  revalidatePath("/admin/settings");
  return { ok: true, message: "Settings saved." };
}
