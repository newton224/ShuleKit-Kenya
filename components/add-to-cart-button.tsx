"use client";

import Link from "next/link";
import { Check, ShoppingCart } from "lucide-react";
import { useCart } from "@/components/cart-provider";
import type { Resource } from "@/types/resource";

export function AddToCartButton({ resource }: { resource: Pick<Resource, "id" | "slug" | "title" | "price" | "grade" | "category"> }) {
  const { add, has, hydrated } = useCart();
  const inCart = hydrated && has(resource.id);

  if (inCart) {
    return (
      <div className="space-y-2">
        <p role="status" className="flex items-center gap-2 text-sm font-semibold text-success">
          <Check className="size-4" aria-hidden="true" />
          Added to your cart
        </p>
        <Link href="/cart" className="btn btn-accent w-full">
          <ShoppingCart className="size-5" aria-hidden="true" />
          Go to cart
        </Link>
      </div>
    );
  }

  return (
    <button
      type="button"
      className="btn btn-accent w-full"
      onClick={() =>
        add({
          id: resource.id,
          slug: resource.slug,
          title: resource.title,
          price: resource.price,
          gradeName: resource.grade.name,
          categoryName: resource.category.name,
        })
      }
    >
      <ShoppingCart className="size-5" aria-hidden="true" />
      {resource.price === 0 ? "Get this free resource" : "Add to cart"}
    </button>
  );
}
