"use client";

import type { Session } from "@supabase/supabase-js";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";

export type AuthUser = { id: string; name: string; email: string };

type AuthContextValue = { user: AuthUser | null; ready: boolean };
const AuthContext = createContext<AuthContextValue>({ user: null, ready: false });

function toUser(session: Session | null): AuthUser | null {
  const u = session?.user;
  if (!u) return null;
  const meta = u.user_metadata as { full_name?: unknown } | undefined;
  const name = typeof meta?.full_name === "string" && meta.full_name.trim() ? meta.full_name.trim() : (u.email ?? "Account");
  return { id: u.id, name, email: u.email ?? "" };
}

/**
 * Tells the UI whether someone is signed in (for the header, bottom bar and save buttons).
 * This is display-only: it never grants access. The server and the database enforce permissions.
 */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  // Re-read the (cookie-backed) session on every navigation, so server-side sign-in/out is reflected.
  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase) {
      setReady(true);
      return;
    }
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (cancelled) return;
      setUser(toUser(data.session));
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => setUser(toUser(session)));
    return () => subscription.unsubscribe();
  }, []);

  const value = useMemo(() => ({ user, ready }), [user, ready]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
