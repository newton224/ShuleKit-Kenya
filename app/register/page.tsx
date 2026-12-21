import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { RegisterForm } from "@/components/auth/forms";
import { AuthUnavailable } from "@/components/auth-unavailable";
import { isSupabaseConfigured } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Create an account",
  robots: { index: false, follow: true },
};

export default function RegisterPage() {
  if (!isSupabaseConfigured()) return <AuthUnavailable mode="register" />;
  return (
    <AuthCard
      title="Create your account"
      subtitle="Buy resources with M-Pesa and download them anytime."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthCard>
  );
}
