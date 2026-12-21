import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/public";

const REASONS = new Set(["suspended", "profile"]);

/**
 * Used when the server must end a session it cannot clear from a Server Component
 * (a suspended account, or a profile that failed to load). Cookies can only be
 * cleared from a route handler, so pages redirect here first.
 */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  if (isSupabaseConfigured()) {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
  }
  const reason = searchParams.get("reason") ?? "";
  const target = REASONS.has(reason) ? `/login?error=${reason}` : "/login";
  return NextResponse.redirect(`${origin}${target}`);
}
