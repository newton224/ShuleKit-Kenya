"use client";

import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { AddToCartButton } from "@/components/add-to-cart-button";
import { DownloadButton } from "@/components/dashboard/download-button";
import { useOwnsResource } from "@/components/use-owns-resource";
import type { Resource } from "@/types/resource";

export function ResourcePurchaseBox({ resource }: { resource: Pick<Resource, "id" | "slug" | "title" | "price" | "grade" | "category"> }) {
  const owned = useOwnsResource(resource.id);
  if (!owned) return <AddToCartButton resource={resource} />;
  return (
    <div className="space-y-3">
      <p className="flex items-center gap-2 font-semibold text-success" role="status">
        <CheckCircle2 className="size-5" aria-hidden="true" />
        You own this resource
      </p>
      <DownloadButton resourceId={resource.id} title={resource.title} />
      <Link href="/dashboard/purchases" className="block text-sm font-semibold text-primary hover:underline">
        View all my purchases
      </Link>
    </div>
  );
}
