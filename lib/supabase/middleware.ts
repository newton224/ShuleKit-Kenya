import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PROTECTED = ["/dashboard", "/admin", "/checkout", "/payment"];
const GUEST_ONLY = ["/login", "/register", "/forgot-password"];

const matches = (path: string, bases: string[]) => bases.some((b) => path === b || path.startsWith(`${b}/`));

/**
 * Refreshes the Supabase session cookie and gates signed-in-only pages.
 * This is a convenience layer: every protected page and action ALSO checks the
 * user on the server (lib/auth.ts), and the database enforces RLS regardless.
 */
export async function updateSession(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const path = request.nextUrl.pathname;

  if (!url || !key) {
    // Not configured: protected areas simply can't be used.
    if (matches(path, PROTECTED)) {
      const target = request.nextUrl.clone();
      target.pathname = "/login";
      target.search = "";
      return NextResponse.redirect(target);
    }
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        toSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  // getUser() validates the token with Supabase Auth (getSession() would only read the cookie).
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && matches(path, PROTECTED)) {
    const target = request.nextUrl.clone();
    target.pathname = "/login";
    target.search = `?next=${encodeURIComponent(path + request.nextUrl.search)}`;
    return NextResponse.redirect(target);
  }

  if (user && matches(path, GUEST_ONLY)) {
    const target = request.nextUrl.clone();
    target.pathname = "/dashboard";
    target.search = "";
    return NextResponse.redirect(target);
  }

  return response;
}
