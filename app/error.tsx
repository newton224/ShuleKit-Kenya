"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("[app] unhandled error", error.digest ?? "");
  }, [error]);

  return (
    <div className="container-page py-20 text-center" role="alert">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 text-4xl">We hit a problem loading this page</h1>
      <p className="mx-auto mt-4 max-w-lg text-lg text-muted">Please try again. If it keeps happening, contact us and we will help.</p>
      <div className="mt-8 flex justify-center gap-3">
        <button type="button" onClick={reset} className="btn btn-primary">
          Try again
        </button>
        <Link href="/" className="btn btn-outline">
          Go home
        </Link>
      </div>
    </div>
  );
}
