"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminContext, audit } from "@/lib/admin";

const schema = z.object({
  userId: z.uuid(),
  op: z.enum(["suspend", "reactivate", "role-customer", "role-contributor", "role-admin"]),
});

/** Suspend/reactivate an account or change its role. Runs with the service role after the admin gate; the database refuses to remove the last admin. */
export async function updateUser(formData: FormData): Promise<void> {
  const ctx = await adminContext();
  const parsed = schema.safeParse({ userId: formData.get("userId"), op: formData.get("op") });
  if (!parsed.success) redirect("/admin/users?error=invalid");
  const { userId, op } = parsed.data;
  if (userId === ctx.adminId) redirect("/admin/users?error=self");

  const patch = op === "suspend" ? { status: "suspended" } : op === "reactivate" ? { status: "active" } : { role: op.replace("role-", "") };
  const { error } = await ctx.db.from("profiles").update(patch).eq("id", userId);
  if (error) {
    redirect(`/admin/users?error=${error.message.includes("last_admin") ? "last_admin" : "failed"}`);
  }
  await audit(ctx, `user.${op}`, "user", userId, patch);
  revalidatePath("/admin/users");
  redirect("/admin/users?notice=updated");
}
