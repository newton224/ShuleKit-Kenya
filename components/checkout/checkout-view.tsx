"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, Lock, ShoppingCart, Smartphone } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { EmptyState } from "@/components/empty-state";
import { formatKsh } from "@/lib/format";
import type { QuoteItem } from "@/app/api/checkout/quote/route";

type Quote = { items: QuoteItem[]; total: number };

export function CheckoutView({ defaultPhone }: { defaultPhone: string }) {
  const router = useRouter();
  const { items: cartItems, hydrated, remove } = useCart();
  const [quote, setQuote] = useState<Quote | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phone, setPhone] = useState(defaultPhone);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cartKey = cartItems.map((i) => i.id).sort().join(",");

  const loadQuote = useCallback(async (ids: string[]) => {
    setLoadError(null);
    try {
      const res = await fetch("/api/checkout/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceIds: ids }),
      });
      const data = (await res.json()) as Quote & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not load your cart.");
      setQuote({ items: data.items, total: data.total });
    } catch (e) {
      setLoadError(e instanceof Error ? e.message : "Could not load your cart.");
    }
  }, []);

  useEffect(() => {
    if (!hydrated || cartKey === "") return;
    void loadQuote(cartKey.split(","));
  }, [hydrated, cartKey, loadQuote]);

  if (!hydrated) return <div className="h-48 animate-pulse rounded-2xl bg-soft" role="status" aria-label="Loading checkout" />;

  if (cartItems.length === 0) {
    return (
      <EmptyState icon={ShoppingCart} title="Your cart is empty" description="Add a resource to your cart before checking out.">
        <Link href="/resources" className="btn btn-primary">
          Browse resources
        </Link>
      </EmptyState>
    );
  }

  if (loadError) {
    return (
      <div className="card p-6" role="alert">
        <p className="font-semibold">{loadError}</p>
        <button type="button" className="btn btn-outline mt-4" onClick={() => void loadQuote(cartKey.split(","))}>
          Try again
        </button>
      </div>
    );
  }

  if (!quote) return <div className="h-48 animate-pulse rounded-2xl bg-soft" role="status" aria-label="Checking prices" />;

  const buyable = quote.items.filter((i) => i.status === "ok");
  const blocked = quote.items.filter((i) => i.status !== "ok");
  const total = quote.total;
  const free = total === 0;
  const priceChanged = quote.items.some((q) => q.status === "ok" && cartItems.find((c) => c.id === q.id)?.price !== q.price);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || buyable.length === 0 || blocked.length > 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceIds: buyable.map((i) => i.id), phone: free ? undefined : phone }),
      });
      const data = (await res.json()) as { ok: boolean; orderId?: string; message?: string };
      if (!res.ok || !data.ok || !data.orderId) {
        setError(data.message ?? "Something went wrong. You have not been charged.");
        setSubmitting(false);
        return;
      }
      router.push(`/payment/status/${data.orderId}`);
    } catch {
      setError("We could not reach the server. Check your connection and try again. You have not been charged.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_24rem]" noValidate>
      <section aria-labelledby="checkout-items">
        <h2 id="checkout-items" className="text-xl">
          Review your order
        </h2>
        <ul className="card mt-4 divide-y divide-border">
          {quote.items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-4 p-4 sm:p-5">
              <div className="min-w-0">
                {item.status === "unavailable" ? (
                  <p className="font-display text-lg font-bold text-muted">This resource is no longer available</p>
                ) : (
                  <Link href={`/resources/${item.slug}`} className="font-display text-lg leading-snug font-bold hover:text-primary">
                    {item.title}
                  </Link>
                )}
                {item.status !== "unavailable" && (
                  <p className="mt-1 text-sm text-muted">
                    {item.categoryName} · {item.gradeName}
                  </p>
                )}
                {item.status === "owned" && <p className="mt-2 text-sm font-semibold text-warning">You already own this. Remove it to continue.</p>}
                {item.status !== "ok" && (
                  <button type="button" onClick={() => remove(item.id)} className="mt-2 text-sm font-semibold text-primary hover:underline">
                    Remove from cart
                  </button>
                )}
              </div>
              {item.status === "ok" && <p className="shrink-0 font-display text-lg font-extrabold">{formatKsh(item.price)}</p>}
            </li>
          ))}
        </ul>
        {priceChanged && (
          <p className="mt-3 flex gap-2 text-sm text-muted" role="status">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Some prices changed since you added them. The prices shown here are the ones you will pay.
          </p>
        )}
      </section>

      <aside className="self-start lg:sticky lg:top-24">
        <div className="card p-5 sm:p-6">
          <h2 className="text-xl">{free ? "Get your resources" : "Pay with M-Pesa"}</h2>
          <dl className="mt-4 space-y-2">
            <div className="flex justify-between text-lg">
              <dt className="font-bold">Total</dt>
              <dd className="font-display font-extrabold">{free ? "Free" : formatKsh(total)}</dd>
            </div>
          </dl>

          {!free && (
            <div className="mt-5">
              <label htmlFor="mpesa-phone" className="mb-1.5 block text-sm font-semibold">
                M-Pesa phone number
              </label>
              <div className="relative">
                <Smartphone className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  id="mpesa-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  required
                  maxLength={20}
                  placeholder="0712 345 678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="input pl-10"
                  aria-describedby="phone-hint"
                />
              </div>
              <p id="phone-hint" className="mt-1.5 text-sm text-muted">
                We will send a PIN prompt to this Safaricom number. Nothing is charged until you enter your PIN.
              </p>
            </div>
          )}

          {error && (
            <p className="mt-4 flex gap-2 rounded-lg border border-danger/40 bg-danger/10 p-3 text-sm" role="alert">
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden="true" />
              {error}
            </p>
          )}

          <button type="submit" disabled={submitting || buyable.length === 0 || blocked.length > 0} className="btn btn-accent mt-5 w-full">
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                {free ? "Adding to your library…" : "Sending M-Pesa prompt…"}
              </>
            ) : free ? (
              "Get for free"
            ) : (
              `Pay ${formatKsh(total)} with M-Pesa`
            )}
          </button>
          <p className="mt-3 flex gap-2 text-sm text-muted">
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            Payments are processed by Safaricom M-Pesa. We never see your PIN.
          </p>
        </div>
      </aside>
    </form>
  );
}
