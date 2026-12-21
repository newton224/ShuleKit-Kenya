import type { Metadata } from "next";
import { FilterLinks, Pager, StatusBadge, TableWrap, formatDateTime, td, th } from "@/components/admin/ui";
import { ADMIN_PAGE_SIZE, adminContext, firstParam, pageParam, safeSearchTerm } from "@/lib/admin";
import { formatKsh } from "@/lib/format";

export const metadata: Metadata = { title: "Orders" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const STATUSES = ["pending", "paid", "failed", "cancelled"];

export default async function AdminOrdersPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const status = STATUSES.includes(firstParam(sp.status) ?? "") ? firstParam(sp.status) : undefined;
  const q = safeSearchTerm(firstParam(sp.q) ?? "");
  const page = pageParam(sp.page);
  const { db } = await adminContext();

  let query = db
    .from("orders")
    .select("id,order_number,total_amount,payment_status,order_status,created_at,profile:profiles!inner(email,full_name),items:order_items(resource:resources(title))", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (status) query = query.eq("payment_status", status);
  if (q) query = query.ilike("order_number", `%${q}%`);
  const { data, count, error } = await query;
  if (error) console.error("[admin] orders failed:", error.message);
  const rows = (data ?? []) as unknown as { id: string; order_number: string; total_amount: number; payment_status: string; created_at: string; profile: { email: string; full_name: string }; items: { resource: { title: string } | null }[] }[];

  return (
    <section aria-labelledby="orders-h" className="space-y-5">
      <h2 id="orders-h" className="text-2xl">Orders</h2>
      <form className="flex flex-col gap-3 sm:flex-row" role="search">
        <label htmlFor="q" className="sr-only">Search by order number</label>
        <input id="q" name="q" defaultValue={q} placeholder="Order number, e.g. SK-261219" className="input sm:max-w-sm" maxLength={60} />
        {status && <input type="hidden" name="status" value={status} />}
        <button className="btn btn-outline" type="submit">Search</button>
      </form>
      <FilterLinks basePath="/admin/orders" param="status" current={status} params={{ q: q || undefined }} options={[{ value: "", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1) }))]} />
      {error ? (
        <div className="card p-6" role="alert">We could not load orders.</div>
      ) : rows.length === 0 ? (
        <div className="card p-6 text-muted">No orders match.</div>
      ) : (
        <TableWrap>
          <thead className="border-b border-border"><tr><th className={th}>Order</th><th className={th}>Customer</th><th className={th}>Items</th><th className={th}>Total</th><th className={th}>Status</th><th className={th}>Placed</th></tr></thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.id}>
                <td className={`${td} font-semibold whitespace-nowrap`}>{r.order_number}</td>
                <td className={td}>{r.profile.full_name || "—"}<br /><span className="text-muted">{r.profile.email}</span></td>
                <td className={`${td} max-w-xs`}>{r.items.map((i) => i.resource?.title ?? "Resource").join(", ")}</td>
                <td className={`${td} whitespace-nowrap`}>{formatKsh(r.total_amount)}</td>
                <td className={td}><StatusBadge value={r.payment_status} /></td>
                <td className={`${td} whitespace-nowrap`}>{formatDateTime(r.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </TableWrap>
      )}
      <Pager page={page} total={count ?? 0} pageSize={ADMIN_PAGE_SIZE} basePath="/admin/orders" params={{ status, q: q || undefined }} />
    </section>
  );
}
