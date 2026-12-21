import Link from "next/link";
import { LockKeyhole } from "lucide-react";

/** Shown only when the Supabase environment variables haven't been configured on the server. */
export function AuthUnavailable({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
  return (
    <div className="container-page py-14">
      <div className="card mx-auto max-w-lg p-8 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-soft text-primary">
          <LockKeyhole className="size-7" aria-hidden="true" />
        </span>
        <h1 className="mt-5 text-3xl">{isLogin ? "Log in" : "Create your account"}</h1>
        <p className="mt-3 text-muted">
          Accounts aren&apos;t available on this site right now. You can still browse every resource, and your cart is saved on this device.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/resources" className="btn btn-primary">
            Browse resources
          </Link>
          <Link href="/" className="btn btn-outline">
            Back to home
          </Link>
        </div>
      </div>
    </div>
  );
}
