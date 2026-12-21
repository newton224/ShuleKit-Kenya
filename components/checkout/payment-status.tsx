"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Loader2, RefreshCw, Smartphone, XCircle } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { formatKsh } from "@/lib/format";
import type { OrderStatus } from "@/lib/payment-status";

const POLL_MS = 4000;
const SLOW_AFTER_MS = 120_000;

export function PaymentStatus({ initial }: { initial: OrderStatus }) {
  const [status, setStatus] = useState<OrderStatus>(initial);
  const [checking, setChecking] = useState(false);
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  const { items: cartItems, remove, hydrated } = useCart();
  const cleaned = useRef(false);

  async function refresh() {
    setChecking(true);
    try {
      const res = await fetch(`/api/orders/${status.orderId}/status`, { cache: "no-store" });
      if (res.ok) setStatus((await res.json()) as OrderStatus);
    } catch {
      /* temporary network problem: keep the last known state and try again */
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    if (status.final) return;
    const poll = setInterval(() => void refresh(), POLL_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status.final, status.orderId]);

  // Once paid, the purchased items leave the cart.
  useEffect(() => {
    if (status.paymentStatus !== "paid" || !hydrated || cleaned.current) return;
    cleaned.current = true;
    const bought = new Set(status.items.map((i) => i.slug));
    cartItems.filter((c) => bought.has(c.slug)).forEach((c) => remove(c.id));
  }, [status, hydrated, cartItems, remove]);

  const waitedMs = now - startedAt;

  if (status.paymentStatus === "paid") {
    return (
      <div className="card mx-auto max-w-2xl p-6 sm:p-8" role="status">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="size-9 text-success" aria-hidden="true" />
          <div>
            <h2 className="text-2xl">{status.total === 0 ? "Added to your library" : "Payment received"}</h2>
            <p className="text-muted">Order {status.orderNumber}</p>
          </div>
        </div>
        {status.receipt && (
          <p className="mt-4 text-sm text-muted">
            M-Pesa receipt: <span className="font-semibold text-foreground">{status.receipt}</span>
          </p>
        )}
        <ul className="mt-5 divide-y divide-border rounded-xl border border-border">
          {status.items.map((i) => (
            <li key={i.slug} className="flex justify-between gap-4 p-3.5">
              <span className="font-semibold">{i.title}</span>
              <span className="shrink-0 text-muted">{formatKsh(i.price)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/dashboard/purchases" className="btn btn-primary">
            Go to My Purchases
          </Link>
          <Link href="/resources" className="btn btn-outline">
            Keep browsing
          </Link>
        </div>
      </div>
    );
  }

  if (status.paymentStatus === "failed" || status.paymentStatus === "cancelled") {
    return (
      <div className="card mx-auto max-w-2xl p-6 sm:p-8" role="alert">
        <div className="flex items-center gap-3">
          <XCircle className="size-9 text-danger" aria-hidden="true" />
          <div>
            <h2 className="text-2xl">{status.paymentStatus === "cancelled" ? "Payment cancelled" : "Payment not completed"}</h2>
            <p className="text-muted">Order {status.orderNumber}</p>
          </div>
        </div>
        <p className="mt-4">{status.message}</p>
        <p className="mt-2 text-sm text-muted">If money left your M-Pesa account, contact us with order number {status.orderNumber} and the M-Pesa message.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/checkout" className="btn btn-accent">
            Try again
          </Link>
          <Link href="/cart" className="btn btn-outline">
            Back to cart
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="card mx-auto max-w-2xl p-6 text-center sm:p-8" role="status" aria-live="polite">
      <div className="mx-auto grid size-16 place-items-center rounded-full bg-soft text-primary">
        <Smartphone className="size-8" aria-hidden="true" />
      </div>
      <h2 className="mt-5 text-2xl">Check your phone</h2>
      <p className="mt-2 text-muted">
        We sent an M-Pesa prompt{status.phoneLast4 ? ` to the number ending ${status.phoneLast4}` : ""} for <strong className="text-foreground">{formatKsh(status.total)}</strong>. Enter your M-Pesa PIN to complete the payment.
      </p>
      <p className="mt-5 inline-flex items-center gap-2 font-semibold text-primary">
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
        Waiting for confirmation…
      </p>
      {waitedMs > SLOW_AFTER_MS && (
        <p className="mt-4 text-sm text-muted">
          This is taking longer than usual. If you entered your PIN, keep this page open: your resources appear here as soon as M-Pesa confirms. If no prompt arrived, you can try again.
        </p>
      )}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => void refresh()} disabled={checking} className="btn btn-outline btn-sm">
          <RefreshCw className={`size-4 ${checking ? "animate-spin" : ""}`} aria-hidden="true" />
          Check status
        </button>
      </div>
      <p className="mt-4 text-xs text-muted">Order {status.orderNumber}</p>
    </div>
  );
}
