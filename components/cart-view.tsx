"use client";

import Link from "next/link";
import { Info, ShoppingCart, Trash2 } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import { EmptyState } from "@/components/empty-state";
import { formatKsh } from "@/lib/format";

export function CartView() {
  const { items, subtotal, hydrated, remove, clear } = useCart();

  if (!hydrated) {
    return <div className="h-48 animate-pulse rounded-2xl bg-soft" role="status" aria-label="Loading your cart" />;
  }

  if (items.length === 0) {
    return (
      <EmptyState icon={ShoppingCart} title="Your cart is empty" description="Find a resource you like and add it to your cart.">
        <Link href="/resources" className="btn btn-primary">
          Browse resources
        </Link>
      </EmptyState>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <section aria-labelledby="cart-items-heading">
        <div className="flex items-center justify-between">
          <h2 id="cart-items-heading" className="text-xl">
            {items.length} item{items.length === 1 ? "" : "s"}
          </h2>
          <button type="button" onClick={clear} className="text-sm font-semibold text-muted hover:text-danger">
            Clear cart
          </button>
        </div>
        <ul className="card mt-4 divide-y divide-border">
          {items.map((item) => (
            <li key={item.id} className="flex items-start justify-between gap-4 p-4 sm:p-5">
              <div className="min-w-0">
                <Link href={`/resources/${item.slug}`} className="font-display text-lg leading-snug font-bold hover:text-primary">
                  {item.title}
                </Link>
                <p className="mt-1 text-sm text-muted">
                  {item.categoryName} · {item.gradeName}
                </p>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-danger"
                  aria-label={`Remove ${item.title} from cart`}
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Remove
                </button>
              </div>
              <p className="shrink-0 font-display text-lg font-extrabold">{formatKsh(item.price)}</p>
            </li>
          ))}
        </ul>
      </section>

      <aside className="self-start lg:sticky lg:top-24">
        <div className="card p-5 sm:p-6">
          <h2 className="text-xl">Order summary</h2>
          <dl className="mt-4 space-y-2">
            <div className="flex justify-between">
              <dt className="text-muted">Subtotal</dt>
              <dd className="font-semibold">{formatKsh(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Discounts</dt>
              <dd className="font-semibold">—</dd>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-lg">
              <dt className="font-bold">Total</dt>
              <dd className="font-display font-extrabold">{subtotal === 0 ? "Free" : formatKsh(subtotal)}</dd>
            </div>
          </dl>
          <Link href="/checkout" className="btn btn-accent mt-5 w-full">
            {subtotal === 0 ? "Continue" : "Checkout with M-Pesa"}
          </Link>
          <p className="mt-3 flex gap-2 text-sm text-muted">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            You will sign in (or create a free account) to pay. Final prices are confirmed at checkout.
          </p>
        </div>
      </aside>
    </div>
  );
}
