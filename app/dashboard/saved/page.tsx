import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ResourceCard } from "@/components/resource-card";
import { SaveResourceButton } from "@/components/save-resource-button";
import { requireUser } from "@/lib/auth";
import { getSavedResources } from "@/lib/dashboard-data";

export const metadata: Metadata = { title: "Saved Resources" };

export default async function SavedPage() {
  await requireUser("/dashboard/saved");
  const { rows, error } = await getSavedResources();
  return (
    <section aria-labelledby="saved-heading">
      <h2 id="saved-heading" className="mb-4 text-2xl">
        Saved resources
      </h2>
      {error ? (
        <EmptyState icon={Bookmark} tone="error" title="We couldn't load your saved resources" description="Please refresh the page, or try again in a moment." />
      ) : rows.length === 0 ? (
        <EmptyState icon={Bookmark} title="Nothing saved yet" description="Use “Save for later” on any resource to keep it here.">
          <Link href="/resources" className="btn btn-primary">
            Browse resources
          </Link>
        </EmptyState>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-col gap-2">
              <ResourceCard resource={r} />
              <SaveResourceButton resourceId={r.id} variant="remove" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
