import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { StatusBadge } from "@/components/admin/ui";
import { requireUser } from "@/lib/auth";
import { getOrders } from "@/lib/dashboard-data";
import { formatDate, formatKsh } from "@/lib/format";

export const metadata: Metadata = { title: "My Orders" };

export default async function OrdersPage() {
  await requireUser("/dashboard/orders");
  const { rows, error } = await getOrders();
  return (
    <section aria-labelledby="orders-heading">
      <h2 id="orders-heading" className="mb-4 text-2xl">
        My orders
      </h2>
      {error ? (
        <EmptyState icon={Receipt} tone="error" title="We couldn't load your orders" description="Please refresh the page, or try again in a moment." />
      ) : rows.length === 0 ? (
        <EmptyState icon={Receipt} title="No orders yet" description="Your orders and M-Pesa receipts will appear here after you check out.">
          <Link href="/resources" className="btn btn-primary">Browse resources</Link>
        </EmptyState>
      ) : (
        <ul className="space-y-4">
          {rows.map((o) => {
            const receipt = o.payments.find((p) => p.mpesa_receipt_number)?.mpesa_receipt_number;
            return (
              <li key={o.id} className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-bold">{o.order_number}</p>
                    <p className="text-sm text-muted">{formatDate(o.created_at)}</p>
                  </div>
                  <div className="text-right">
                    <StatusBadge value={o.payment_status} />
                    <p className="mt-1 font-display text-lg font-extrabold">{o.total_amount === 0 ? "Free" : formatKsh(o.total_amount)}</p>
                  </div>
                </div>
                <ul className="mt-3 divide-y divide-border rounded-xl border border-border text-sm">
                  {o.items.map((i, idx) => (
                    <li key={idx} className="flex justify-between gap-3 p-3">
                      {i.resource ? <Link href={`/resources/${i.resource.slug}`} className="font-semibold hover:text-primary">{i.resource.title}</Link> : <span>Resource</span>}
                      <span className="shrink-0 text-muted">{i.price_at_purchase === 0 ? "Free" : formatKsh(i.price_at_purchase)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <span className="text-muted">{receipt ? <>M-Pesa receipt: <strong className="text-foreground">{receipt}</strong></> : o.payment_status === "paid" ? "Free order" : "No payment received"}</span>
                  {o.payment_status === "pending" && <Link href={`/payment/status/${o.id}`} className="font-semibold text-primary hover:underline">Check payment status</Link>}
                  {o.payment_status === "paid" && <Link href="/dashboard/purchases" className="font-semibold text-primary hover:underline">Go to downloads</Link>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
