import type { Metadata } from "next";
import { Pager, TableWrap, formatDateTime, td, th } from "@/components/admin/ui";
import { ADMIN_PAGE_SIZE, adminContext, pageParam } from "@/lib/admin";

export const metadata: Metadata = { title: "Activity log" };
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminAuditPage({ searchParams }: { searchParams: SP }) {
  const page = pageParam((await searchParams).page);
  const { db } = await adminContext();
  const { data, count, error } = await db
    .from("admin_audit_log")
    .select("id,action,target_type,target_id,details,created_at,admin:profiles(email)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (error) console.error("[admin] audit failed:", error.message);
  const rows = (data ?? []) as unknown as { id: number; action: string; target_type: string | null; target_id: string | null; details: Record<string, unknown>; created_at: string; admin: { email: string } | null }[];

  return (
    <section aria-labelledby="au-h" className="space-y-5">
      <h2 id="au-h" className="text-2xl">Activity log</h2>
      <p className="max-w-2xl text-muted">Every change made by an administrator: who did what, and when. Entries cannot be edited or deleted from the website.</p>
      {error ? <div className="card p-6" role="alert">We could not load the log.</div> : rows.length === 0 ? (
        <div className="card p-6 text-muted">Nothing recorded yet.</div>
      ) : (
        <TableWrap>
          <thead className="border-b border-border"><tr><th className={th}>When</th><th className={th}>Admin</th><th className={th}>Action</th><th className={th}>Details</th></tr></thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className={`${td} whitespace-nowrap`}>{formatDateTime(r.created_at)}</td>
                <td className={td}>{r.admin?.email ?? "—"}</td>
                <td className={`${td} font-semibold`}>{r.action}</td>
                <td className={`${td} max-w-sm break-words text-muted`}>{r.target_type ? `${r.target_type} ` : ""}{Object.keys(r.details ?? {}).length ? JSON.stringify(r.details) : ""}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
      <Pager page={page} total={count ?? 0} pageSize={ADMIN_PAGE_SIZE} basePath="/admin/audit" />
    </section>
  );
}
