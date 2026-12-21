import type { Metadata } from "next";
import { ManualConfirmForm } from "@/components/admin/manual-confirm-form";
import { FilterLinks, Pager, StatusBadge, TableWrap, formatDateTime, td, th } from "@/components/admin/ui";
import { ADMIN_PAGE_SIZE, adminContext, firstParam, pageParam } from "@/lib/admin";
import { formatKsh } from "@/lib/format";

export const metadata: Metadata = { title: "Payments" };
type SP = Promise<Record<string, string | string[] | undefined>>;
const FILTERS = ["review", "success", "pending", "failed", "cancelled", "timeout"];

type Row = {
  id: string; amount: number; phone_number: string; transaction_status: string; mpesa_receipt_number: string | null; result_desc: string | null;
  checkout_request_id: string | null; created_at: string; order: { order_number: string } | null; profile: { email: string } | null;
};

export default async function AdminPaymentsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const filter = FILTERS.includes(firstParam(sp.filter) ?? "") ? firstParam(sp.filter) : undefined;
  const page = pageParam(sp.page);
  const { db } = await adminContext();

  let query = db
    .from("payments")
    .select("id,amount,phone_number,transaction_status,mpesa_receipt_number,result_desc,checkout_request_id,created_at,order:orders(order_number),profile:profiles(email)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * ADMIN_PAGE_SIZE, page * ADMIN_PAGE_SIZE - 1);
  if (filter === "review") {
    const cutoff = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    query = query.or(`and(transaction_status.in.(pending,timeout),checkout_request_id.not.is.null,created_at.lt.${cutoff}),and(transaction_status.eq.failed,result_desc.like.Amount mismatch*)`);
  } else if (filter) query = query.eq("transaction_status", filter);
  const { data, count, error } = await query;
  if (error) console.error("[admin] payments failed:", error.message);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <section aria-labelledby="pay-h" className="space-y-5">
      <h2 id="pay-h" className="text-2xl">Payments</h2>
      <p className="max-w-2xl text-muted">
        Customers are only given their files after Safaricom confirms payment. <strong>Needs review</strong> shows payments still waiting for a confirmation after 15 minutes, and payments whose amount did not match.
      </p>
      <FilterLinks basePath="/admin/payments" param="filter" current={filter} options={[{ value: "", label: "All" }, { value: "review", label: "Needs review" }, ...FILTERS.slice(1).map((f) => ({ value: f, label: f[0].toUpperCase() + f.slice(1) }))]} />
      {error ? (
        <div className="card p-6" role="alert">We could not load payments.</div>
      ) : rows.length === 0 ? (
        <div className="card p-6 text-muted">No payments match. They appear here when customers pay with M-Pesa.</div>
      ) : (
        <TableWrap>
          <thead className="border-b border-border"><tr><th className={th}>Order</th><th className={th}>Customer / phone</th><th className={th}>Amount</th><th className={th}>Status</th><th className={th}>Receipt</th><th className={th}>Started</th></tr></thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => {
              const canConfirm = Boolean(r.checkout_request_id) && ["pending", "timeout"].includes(r.transaction_status);
              return (
                <tr key={r.id}>
                  <td className={`${td} font-semibold whitespace-nowrap`}>{r.order?.order_number ?? "—"}</td>
                  <td className={td}>{r.profile?.email ?? "—"}<br /><span className="text-muted">{r.phone_number}</span></td>
                  <td className={`${td} whitespace-nowrap`}>{formatKsh(r.amount)}</td>
                  <td className={td}>
                    <StatusBadge value={r.transaction_status} />
                    {r.result_desc && <p className="mt-1 max-w-56 text-xs text-muted">{r.result_desc}</p>}
                    {canConfirm && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs font-semibold text-primary">Confirm manually</summary>
                        <p className="mt-1 max-w-64 text-xs text-muted">Only if you have seen the real M-Pesa message or statement for this exact amount.</p>
                        <ManualConfirmForm paymentId={r.id} />
                      </details>
                    )}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{r.mpesa_receipt_number ?? "—"}</td>
                  <td className={`${td} whitespace-nowrap`}>{formatDateTime(r.created_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </TableWrap>
      )}
      <Pager page={page} total={count ?? 0} pageSize={ADMIN_PAGE_SIZE} basePath="/admin/payments" params={{ filter }} />
    </section>
  );
}
