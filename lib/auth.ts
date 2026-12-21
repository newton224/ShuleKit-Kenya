import "server-only";
import type { User } from "@supabase/supabase-js";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/public";

export type Profile = {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: "customer" | "contributor" | "admin";
  status: "active" | "suspended";
  created_at: string;
};

/** The verified signed-in user (validated with Supabase Auth, not just read from a cookie). */
export const getSessionUser = cache(async (): Promise<User | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});

export const getProfile = cache(async (): Promise<Profile | null> => {
  const user = await getSessionUser();
  if (!user) return null;
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("profiles")
    .select("id,full_name,email,phone,role,status,created_at")
    .eq("id", user.id)
    .maybeSingle();
  if (error) {
    console.error("[auth] profile lookup failed:", error.message);
    return null;
  }
  return data as Profile | null;
});

/**
 * Gate for signed-in pages and actions. Always call this on the server; never rely on
 * hidden links or middleware alone. Suspended accounts are signed out immediately.
 */
export async function requireUser(next = "/dashboard") {
  const user = await getSessionUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);

  const profile = await getProfile();
  if (!profile) redirect("/auth/signout?reason=profile");
  if (profile.status === "suspended") redirect("/auth/signout?reason=suspended");
  return { user, profile };
}

/** Gate for the admin area. Non-admins get a 404 so the area's existence isn't revealed. */
export async function requireAdmin() {
  const ctx = await requireUser("/admin");
  if (ctx.profile.role !== "admin") notFound();
  return ctx;
}
