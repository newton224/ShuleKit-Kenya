import type { Metadata } from "next";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { PurchaseList } from "@/components/dashboard/purchase-list";
import { requireUser } from "@/lib/auth";
import { getPurchases } from "@/lib/dashboard-data";

export const metadata: Metadata = { title: "My Purchases" };

export default async function PurchasesPage() {
  await requireUser("/dashboard/purchases");
  const { rows, error } = await getPurchases();
  return (
    <section aria-labelledby="purchases-heading">
      <h2 id="purchases-heading" className="mb-4 text-2xl">
        My purchases
      </h2>
      {error ? (
        <EmptyState icon={Receipt} tone="error" title="We couldn't load your purchases" description="Please refresh the page, or try again in a moment." />
      ) : rows.length === 0 ? (
        <EmptyState icon={Receipt} title="No purchases yet" description="Resources you buy will appear here, ready to download.">
          <Link href="/resources" className="btn btn-primary">
            Browse resources
          </Link>
        </EmptyState>
      ) : (
        <PurchaseList rows={rows} />
      )}
    </section>
  );
}
