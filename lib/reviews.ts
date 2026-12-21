import { createPublicClient, isSupabaseConfigured } from "@/lib/supabase/public";

export type ReviewRow = { id: string; rating: number; comment: string | null; created_at: string };
export type ReviewSummary = { count: number; average: number | null; items: ReviewRow[] };

/** Public review data for a resource. Reviewer identity is never exposed (the database does not grant user_id). */
export async function getReviews(resourceId: string): Promise<ReviewSummary> {
  const empty: ReviewSummary = { count: 0, average: null, items: [] };
  if (!isSupabaseConfigured()) return empty;
  try {
    const db = createPublicClient();
    const { data, error } = await db
      .from("reviews")
      .select("id,rating,comment,created_at")
      .eq("resource_id", resourceId)
      .order("created_at", { ascending: false })
      .limit(500);
    if (error || !data?.length) return empty;
    const rows = data as ReviewRow[];
    const average = Math.round((rows.reduce((s, r) => s + r.rating, 0) / rows.length) * 10) / 10;
    return { count: rows.length, average, items: rows.slice(0, 20) };
  } catch {
    return empty;
  }
}
