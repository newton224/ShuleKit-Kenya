"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";

type Props = { resourceId: string; resourceSlug?: string; variant?: "toggle" | "remove" };

/**
 * Saves / unsaves a resource using the signed-in user's own session. Row Level Security
 * (user_id = auth.uid()) is what guarantees nobody can read or change someone else's list.
 */
export function SaveResourceButton({ resourceId, resourceSlug, variant = "toggle" }: Props) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const [saved, setSaved] = useState<boolean | null>(variant === "remove" ? true : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supabase = getBrowserSupabase();

  useEffect(() => {
    if (variant === "remove" || !user || !supabase) return;
    let cancelled = false;
    supabase
      .from("saved_resources")
      .select("id", { head: true, count: "exact" })
      .eq("resource_id", resourceId)
      .then(({ count }) => {
        if (!cancelled) setSaved((count ?? 0) > 0);
      });
    return () => {
      cancelled = true;
    };
  }, [user, supabase, resourceId, variant]);

  if (!supabase) return null;
  if (!ready) return <div className="h-11" aria-hidden="true" />;

  if (!user) {
    const next = resourceSlug ? `/resources/${resourceSlug}` : "/dashboard/saved";
    return (
      <Link href={`/login?next=${encodeURIComponent(next)}`} className="btn btn-outline w-full">
        <Bookmark className="size-5" aria-hidden="true" />
        Log in to save
      </Link>
    );
  }

  async function toggle() {
    if (!supabase || !user || busy) return;
    setBusy(true);
    setError(null);
    const { error: err } = saved
      ? await supabase.from("saved_resources").delete().eq("user_id", user.id).eq("resource_id", resourceId)
      : await supabase.from("saved_resources").insert({ user_id: user.id, resource_id: resourceId });
    setBusy(false);
    // 23505 = already saved (double click / another tab): treat as success.
    if (err && err.code !== "23505") {
      setError("Couldn't update your saved list. Please try again.");
      return;
    }
    setSaved(!saved);
    if (variant === "remove") router.refresh();
  }

  const isSaved = saved === true;
  return (
    <div>
      <button
        type="button"
        onClick={toggle}
        disabled={busy || saved === null}
        aria-pressed={variant === "toggle" ? isSaved : undefined}
        className={variant === "remove" ? "btn btn-ghost btn-sm w-full" : "btn btn-outline w-full"}
      >
        {busy ? (
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        ) : isSaved ? (
          <BookmarkCheck className="size-5 text-primary" aria-hidden="true" />
        ) : (
          <Bookmark className="size-5" aria-hidden="true" />
        )}
        {variant === "remove" ? "Remove from saved" : isSaved ? "Saved" : "Save for later"}
      </button>
      {error && (
        <p role="alert" className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
