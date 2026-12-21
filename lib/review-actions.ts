"use server";

import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rate-limit";
import { reviewSchema } from "@/lib/validation/review";
import type { ActionState } from "@/lib/action-state";

/**
 * Create or update the signed-in user's review. Runs as the USER (not the service role), so
 * the database itself enforces that only a genuine buyer can review, and only as themselves.
 */
export async function submitReview(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await getSessionUser();
  if (!user) return { error: "Please sign in to leave a review." };
  if (!rateLimit(`review:${user.id}`, 10, 60 * 60).allowed) return { error: "You are reviewing too quickly. Please try again later." };

  const parsed = reviewSchema.safeParse({ resourceId: formData.get("resourceId"), rating: formData.get("rating"), comment: formData.get("comment") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid review." };
  const { resourceId, rating, comment } = parsed.data;

  const supabase = await createServerSupabase();
  const insert = await supabase.from("reviews").insert({ user_id: user.id, resource_id: resourceId, rating, comment });
  if (insert.error) {
    if (insert.error.code === "23505") {
      // Already reviewed: update. RLS limits this to the user's own row.
      const update = await supabase.from("reviews").update({ rating, comment }).eq("resource_id", resourceId);
      if (update.error) return { error: "We could not update your review." };
    } else if (insert.error.code === "42501" || /row-level security/i.test(insert.error.message)) {
      return { error: "Only customers who bought this resource can review it." };
    } else {
      console.error("[review] insert failed:", insert.error.message);
      return { error: "We could not save your review. Please try again." };
    }
  }
  const { data: res } = await supabase.from("resources").select("slug").eq("id", resourceId).maybeSingle();
  if (res?.slug) revalidatePath(`/resources/${res.slug as string}`);
  return { ok: true, message: "Thank you! Your review has been saved." };
}
