"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminContext, audit } from "@/lib/admin";

/** Remove an abusive or inappropriate review. Admin only; logged in the activity log. */
export async function deleteReview(formData: FormData): Promise<void> {
  const ctx = await adminContext();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/reviews");
  const { data: review } = await ctx.db.from("reviews").select("id,resource_id,rating,comment").eq("id", id.data).maybeSingle();
  const { error } = await ctx.db.from("reviews").delete().eq("id", id.data);
  if (error) redirect("/admin/reviews?error=failed");
  await audit(ctx, "review.delete", "review", id.data, { rating: review?.rating, comment: review?.comment });
  if (review?.resource_id) {
    const { data: res } = await ctx.db.from("resources").select("slug").eq("id", review.resource_id as string).maybeSingle();
    if (res?.slug) revalidatePath(`/resources/${res.slug as string}`);
  }
  revalidatePath("/admin/reviews");
  redirect("/admin/reviews?notice=deleted");
}
