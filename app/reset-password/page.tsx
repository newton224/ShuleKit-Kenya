import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { ResetPasswordForm } from "@/components/auth/forms";
import { AuthUnavailable } from "@/components/auth-unavailable";
import { getSessionUser } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage() {
  if (!isSupabaseConfigured()) return <AuthUnavailable mode="login" />;

  // The emailed link signs the user in temporarily (via /auth/callback). No session = invalid or expired link.
  const user = await getSessionUser();
  if (!user) {
    return (
      <AuthCard title="Link expired" subtitle="This password reset link is invalid or has expired.">
        <Link href="/forgot-password" className="btn btn-primary w-full">
          Request a new link
        </Link>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Choose a new password" subtitle="Pick a strong password you don't use anywhere else.">
      <ResetPasswordForm />
    </AuthCard>
  );
}
