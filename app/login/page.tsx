import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/auth/auth-card";
import { LoginForm } from "@/components/auth/forms";
import { AuthUnavailable } from "@/components/auth-unavailable";
import { FormMessage } from "@/components/auth/fields";
import { safeNextPath } from "@/lib/safe-redirect";
import { isSupabaseConfigured } from "@/lib/supabase/public";

export const metadata: Metadata = {
  title: "Log in",
  robots: { index: false, follow: true },
};

const errors: Record<string, string> = {
  link: "That link is invalid or has expired. Please log in, or request a new link.",
  suspended: "This account has been suspended. Please contact support.",
  profile: "We couldn't load your account. Please try again, or contact support.",
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function LoginPage({ searchParams }: Props) {
  if (!isSupabaseConfigured()) return <AuthUnavailable mode="login" />;

  const params = await searchParams;
  const nextRaw = typeof params.next === "string" ? params.next : undefined;
  const next = nextRaw ? safeNextPath(nextRaw) : undefined;
  const errorKey = typeof params.error === "string" ? params.error : "";

  return (
    <AuthCard
      title="Welcome back"
      subtitle="Log in to see your purchases and downloads."
      footer={
        <>
          New to ShuleKit?{" "}
          <Link href="/register" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      {errors[errorKey] && (
        <div className="mb-4">
          <FormMessage error={errors[errorKey]} />
        </div>
      )}
      <LoginForm next={next} />
    </AuthCard>
  );
}
