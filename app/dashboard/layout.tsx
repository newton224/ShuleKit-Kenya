import type { Metadata } from "next";
import Link from "next/link";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { requireUser } from "@/lib/auth";

// Always rendered per request: these pages are personal and depend on the visitor's session.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "My Account", template: "%s | My Account" },
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // Server-side gate: no signed-in user (or a suspended one) never reaches any dashboard page.
  const { profile } = await requireUser();
  const firstName = profile.full_name.split(" ")[0] || "there";

  return (
    <div className="container-page py-8 sm:py-10">
      <header className="mb-6">
        <p className="eyebrow">My account</p>
        <h1 className="mt-1 text-2xl sm:text-3xl">Hello, {firstName}</h1>
        {profile.role === "admin" && (
          <Link href="/admin" className="btn btn-outline btn-sm mt-3">
            Open admin area
          </Link>
        )}
      </header>
      <div className="grid gap-6 lg:grid-cols-[15rem_1fr] lg:gap-8">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <DashboardNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
