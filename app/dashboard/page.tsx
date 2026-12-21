import type { Metadata } from "next";
import Link from "next/link";
import { Bookmark, Download, Receipt } from "lucide-react";
import { PurchaseList, DownloadList } from "@/components/dashboard/purchase-list";
import { FormMessage } from "@/components/auth/fields";
import { requireUser } from "@/lib/auth";
import { getCounts, getDownloads, getPurchases } from "@/lib/dashboard-data";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Overview" };

const notices: Record<string, string> = {
  verified: "Your email has been verified. Welcome to ShuleKit Kenya!",
  "password-updated": "Your password has been updated.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function DashboardPage({ searchParams }: Props) {
  const { profile } = await requireUser();
  const params = await searchParams;
  const notice = typeof params.notice === "string" ? notices[params.notice] : undefined;

  const [counts, purchases, downloads] = await Promise.all([getCounts(), getPurchases(3), getDownloads(3)]);

  const stats = [
    { label: "Total purchases", value: counts.purchases, Icon: Receipt, href: "/dashboard/purchases" },
    { label: "Downloads", value: counts.downloads, Icon: Download, href: "/dashboard/downloads" },
    { label: "Saved resources", value: counts.saved, Icon: Bookmark, href: "/dashboard/saved" },
  ];

  return (
    <div className="space-y-8">
      {notice && <FormMessage message={notice} />}

      <ul className="grid gap-4 sm:grid-cols-3">
        {stats.map(({ label, value, Icon, href }) => (
          <li key={label}>
            <Link href={href} className="card flex items-center gap-4 p-5 transition hover:border-primary">
              <span className="grid size-12 place-items-center rounded-xl bg-soft text-primary">
                <Icon className="size-6" aria-hidden="true" />
              </span>
              <span>
                <span className="block font-display text-3xl font-extrabold">{value}</span>
                <span className="text-sm text-muted">{label}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <section aria-labelledby="recent-purchases">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-purchases" className="text-xl">
            Recent purchases
          </h2>
          {purchases.rows.length > 0 && (
            <Link href="/dashboard/purchases" className="text-sm font-semibold text-primary hover:underline">
              View all
            </Link>
          )}
        </div>
        {purchases.rows.length > 0 ? (
          <PurchaseList rows={purchases.rows} />
        ) : (
          <p className="card p-5 text-muted">
            {purchases.error ? "We couldn't load your purchases right now." : "You haven't bought anything yet. "}
            {!purchases.error && (
              <Link href="/resources" className="font-semibold text-primary hover:underline">
                Browse resources
              </Link>
            )}
          </p>
        )}
      </section>

      <section aria-labelledby="recent-downloads">
        <h2 id="recent-downloads" className="mb-3 text-xl">
          Recent downloads
        </h2>
        {downloads.rows.length > 0 ? (
          <DownloadList rows={downloads.rows} />
        ) : (
          <p className="card p-5 text-muted">{downloads.error ? "We couldn't load your downloads right now." : "Your downloads will appear here."}</p>
        )}
      </section>

      <section aria-labelledby="account-info" className="card p-5">
        <h2 id="account-info" className="text-xl">
          Account
        </h2>
        <dl className="mt-3 grid gap-x-6 gap-y-2 text-[0.95rem] sm:grid-cols-[8rem_1fr]">
          <dt className="text-muted">Name</dt>
          <dd className="font-medium">{profile.full_name || "—"}</dd>
          <dt className="text-muted">Email</dt>
          <dd className="font-medium break-all">{profile.email}</dd>
          <dt className="text-muted">Phone</dt>
          <dd className="font-medium">{profile.phone ? `+${profile.phone.replace(/^\+/, "")}` : "Not added"}</dd>
          <dt className="text-muted">Member since</dt>
          <dd className="font-medium">{formatDate(profile.created_at)}</dd>
        </dl>
        <Link href="/dashboard/profile" className="btn btn-outline btn-sm mt-4">
          Edit profile
        </Link>
      </section>
    </div>
  );
}
