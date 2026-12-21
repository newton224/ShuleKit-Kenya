import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Admin" },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Non-admins get a 404; signed-out visitors are sent to sign in. Every admin page and action re-checks this.
  await requireAdmin();
  return (
    <div className="container-page py-8 sm:py-10">
      <header className="mb-6">
        <p className="eyebrow">Administration</p>
        <h1 className="mt-1 text-2xl sm:text-3xl">ShuleKit admin</h1>
      </header>
      <div className="grid gap-6 lg:grid-cols-[15rem_1fr] lg:gap-8">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <AdminNav />
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
