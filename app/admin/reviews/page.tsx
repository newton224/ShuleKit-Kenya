import type { Metadata } from "next";
import Link from "next/link";
import { Pager, formatDateTime } from "@/components/admin/ui";
import { Stars } from "@/components/reviews/stars";
import { ADMIN_PAGE_SIZE, adminContext, firstParam, pageParam } from "@/lib/admin";
import { deleteReview } from "@/lib/admin/review-actions";

export const metadata: Metadata = { title: "Reviews" };
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminReviewsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const page = pageParam(sp.page);
  const { db } = await adminContext();
  const { data, count, error } = await db
    .from("reviews")
    .select("id,rating,comment,created_at,resource:resources(title,slug),profile:profiles(email,full_name)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (error) console.error("[admin] reviews failed:", error.message);
  const rows = (data ?? []) as unknown as { id: string; rating: number; comment: string | null; created_at: string; resource: { title: string; slug: string } | null; profile: { email: string; full_name: string } | null }[];
  const notice = firstParam(sp.notice) === "deleted" ? "Review removed." : null;

  return (
    <section aria-labelledby="rv-h" className="space-y-5">
      <h2 id="rv-h" className="text-2xl">Reviews</h2>
      <p className="max-w-2xl text-muted">Only customers who bought a resource can review it. Remove a review only if it is abusive, spam or off topic; removals are logged.</p>
      {notice && <p className="rounded-lg border border-success/40 bg-success/10 p-3 text-sm" role="status">{notice}</p>}
      {error ? <div className="card p-6" role="alert">We could not load reviews.</div> : rows.length === 0 ? (
        <div className="card p-6 text-muted">No reviews yet.</div>
      ) : (
        <ul className="card divide-y divide-border">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3"><Stars value={r.rating} /><span className="text-sm text-muted">{formatDateTime(r.created_at)}</span></div>
                <p className="mt-1 text-sm">
                  {r.resource ? <Link href={`/resources/${r.resource.slug}`} className="font-semibold hover:text-primary">{r.resource.title}</Link> : "Deleted resource"}
                  <span className="text-muted"> · {r.profile?.email ?? "unknown"}</span>
                </p>
                {r.comment && <p className="mt-2 whitespace-pre-line">{r.comment}</p>}
              </div>
              <form action={deleteReview}>
                <input type="hidden" name="id" value={r.id} />
                <button className="btn btn-outline btn-sm text-danger">Remove</button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <Pager page={page} total={count ?? 0} pageSize={ADMIN_PAGE_SIZE} basePath="/admin/reviews" />
    </section>
  );
}
