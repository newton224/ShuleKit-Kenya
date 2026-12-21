import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Service-role client. BYPASSES Row Level Security. Server-only: the `server-only`
 * import makes the build fail if this file is ever imported from client code.
 * Only use it after the caller has been authenticated and authorised in code, for
 * things users must not do themselves (create orders, record payments, sign
 * download URLs, change roles).
 */
export function createServiceSupabase(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Supabase service role is not configured.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
