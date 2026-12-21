import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { adminContext } from "@/lib/admin";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const { db } = await adminContext();
  const { data } = await db.from("app_settings").select("key,value").in("key", ["download_limit_per_purchase", "signed_url_ttl_seconds"]);
  const get = (key: string, fallback: number) => {
    const n = Number(data?.find((r) => r.key === key)?.value);
    return Number.isFinite(n) ? n : fallback;
  };
  return (
    <section aria-labelledby="set-h" className="space-y-5">
      <h2 id="set-h" className="text-2xl">Settings</h2>
      <SettingsForm downloadLimit={get("download_limit_per_purchase", 10)} urlTtl={get("signed_url_ttl_seconds", 60)} />
    </section>
  );
}
