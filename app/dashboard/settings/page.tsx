import type { Metadata } from "next";
import { ChangePasswordForm } from "@/components/auth/forms";
import { SignOutButton } from "@/components/sign-out-button";
import { requireUser } from "@/lib/auth";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = { title: "Account Settings" };

export default async function SettingsPage() {
  const { profile } = await requireUser("/dashboard/settings");
  return (
    <div className="max-w-xl space-y-8">
      <section aria-labelledby="password-heading">
        <h2 id="password-heading" className="mb-4 text-2xl">
          Change password
        </h2>
        <div className="card p-5 sm:p-6">
          <ChangePasswordForm />
        </div>
      </section>

      <section aria-labelledby="session-heading">
        <h2 id="session-heading" className="mb-4 text-2xl">
          Session
        </h2>
        <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
          <p className="text-muted">
            Signed in as <span className="font-semibold break-all text-foreground">{profile.email}</span>
          </p>
          <SignOutButton />
        </div>
      </section>

      <section aria-labelledby="data-heading">
        <h2 id="data-heading" className="mb-4 text-2xl">
          Your data
        </h2>
        <div className="card p-5 text-muted">
          To get a copy of your data or have your account deleted, email{" "}
          <a href={`mailto:${siteConfig.contactEmail}?subject=Account%20data%20request`} className="font-semibold text-primary underline">
            {siteConfig.contactEmail}
          </a>
          . Payment records may need to be kept for tax and accounting purposes, as explained in our privacy policy.
        </div>
      </section>
    </div>
  );
}
