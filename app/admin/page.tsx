import Link from "next/link";
import { AlertTriangle, CheckCircle2, CircleAlert } from "lucide-react";
import { StatCard, StatusBadge, TableWrap, formatDateTime, td, th } from "@/components/admin/ui";
import { adminContext } from "@/lib/admin";
import { systemChecks } from "@/lib/admin/system-check";
import { formatKsh } from "@/lib/format";

type Overview = {
  users_total: number; users_30d: number; resources_published: number; resources_draft: number;
  orders_paid: number; orders_pending: number; revenue_total: number; revenue_30d: number; downloads_30d: number; needs_review: number;
};

export default async function AdminOverviewPage() {
  const { db } = await adminContext();
  const [overview, recent] = await Promise.all([
    db.rpc("admin_overview"),
    db.from("orders").select("id,order_number,total_amount,payment_status,created_at,profile:profiles(email)").order("created_at", { ascending: false }).limit(8),
  ]);
  if (overview.error) console.error("[admin] overview failed:", overview.error.message);
  const o = overview.data as Overview | null;

  if (!o) {
    return <div className="card p-6" role="alert">We could not load the overview. Check the database connection and that all migrations have been run.</div>;
  }
  const money = (n: number) => (n === 0 ? "KSh 0" : formatKsh(n));
  const rows = (recent.data ?? []) as unknown as { id: string; order_number: string; total_amount: number; payment_status: string; created_at: string; profile: { email: string } | null }[];

  return (
    <div className="space-y-8">
      {o.needs_review > 0 && (
        <Link href="/admin/payments?filter=review" className="card flex items-start gap-3 border-warning/60 p-4 hover:border-warning">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
          <span>
            <strong>{o.needs_review} payment{o.needs_review === 1 ? "" : "s"} need review.</strong> A callback may be missing, or an amount did not match. Open the list to resolve them.
          </span>
        </Link>
      )}
      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Revenue (all time)" value={money(o.revenue_total)} hint="Confirmed M-Pesa payments" />
        <StatCard label="Revenue (30 days)" value={money(o.revenue_30d)} />
        <StatCard label="Paid orders" value={String(o.orders_paid)} hint={`${o.orders_pending} pending`} />
        <StatCard label="Downloads (30 days)" value={String(o.downloads_30d)} />
        <StatCard label="Published resources" value={String(o.resources_published)} hint={`${o.resources_draft} draft or unpublished`} />
        <StatCard label="Customers" value={String(o.users_total)} hint={`${o.users_30d} joined in 30 days`} />
      </section>

      <section aria-labelledby="setup-check">
        <h2 id="setup-check" className="mb-3 text-xl">Setup check</h2>
        <ul className="card divide-y divide-border">
          {systemChecks().map((c) => (
            <li key={c.label} className="flex items-start gap-3 p-3.5 text-sm">
              {c.ok ? <CheckCircle2 className="mt-0.5 size-4.5 shrink-0 text-success" aria-label="OK" /> : <CircleAlert className="mt-0.5 size-4.5 shrink-0 text-warning" aria-label="Needs attention" />}
              <span><strong>{c.label}.</strong> <span className="text-muted">{c.detail}</span></span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="recent-orders">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-orders" className="text-xl">Recent orders</h2>
          <Link href="/admin/orders" className="text-sm font-semibold text-primary hover:underline">View all</Link>
        </div>
        {rows.length === 0 ? (
          <div className="card p-6 text-muted">No orders yet. They appear here as customers check out.</div>
        ) : (
          <TableWrap>
            <thead className="border-b border-border"><tr><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Total</th><th className={th}>Status</th><th className={th}>Placed</th></tr></thead>
            <tbody className="divide-y divide-border">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={`${td} font-semibold`}>{r.order_number}</td>
                  <td className={td}>{r.profile?.email ?? "—"}</td>
                  <td className={td}>{formatKsh(r.total_amount)}</td>
                  <td className={td}><StatusBadge value={r.payment_status} /></td>
                  <td className={td}>{formatDateTime(r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </section>
    </div>
  );
}
