import type { Metadata } from "next";
import { Download } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { DownloadList } from "@/components/dashboard/purchase-list";
import { requireUser } from "@/lib/auth";
import { getDownloads } from "@/lib/dashboard-data";

export const metadata: Metadata = { title: "My Downloads" };

export default async function DownloadsPage() {
  await requireUser("/dashboard/downloads");
  const { rows, error } = await getDownloads();
  return (
    <section aria-labelledby="downloads-heading">
      <h2 id="downloads-heading" className="mb-4 text-2xl">
        My downloads
      </h2>
      {error ? (
        <EmptyState icon={Download} tone="error" title="We couldn't load your downloads" description="Please refresh the page, or try again in a moment." />
      ) : rows.length === 0 ? (
        <EmptyState icon={Download} title="No downloads yet" description="Your download history will appear here after you download a purchased resource." />
      ) : (
        <DownloadList rows={rows} />
      )}
    </section>
  );
}
