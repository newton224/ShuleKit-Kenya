"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/auth-provider";
import { getBrowserSupabase } from "@/lib/supabase/client";

/**
 * Whether the signed-in visitor has bought this resource. Display only: the server and the
 * database enforce access to files and reviews. Resource pages are cached for everyone, so
 * this per-person check has to happen in the browser, as the user (Row Level Security).
 */
export function useOwnsResource(resourceId: string): boolean {
  const { user, ready } = useAuth();
  const [owned, setOwned] = useState(false);
  const userId = user?.id;

  useEffect(() => {
    if (!ready) return;
    const supabase = getBrowserSupabase();
    if (!userId || !supabase) {
      setOwned(false);
      return;
    }
    let cancelled = false;
    supabase
      .from("purchases")
      .select("id", { count: "exact", head: true })
      .eq("resource_id", resourceId)
      .then(({ count, error }) => {
        if (!cancelled) setOwned(!error && (count ?? 0) > 0);
      });
    return () => {
      cancelled = true;
    };
  }, [ready, userId, resourceId]);

  return owned;
}
