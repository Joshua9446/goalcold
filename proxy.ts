import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 request proxy (formerly "middleware"). Runs on every matched
 * request: refreshes the Supabase session from cookies and gates protected
 * routes on the server, before any page renders.
 */

/**
 * Routes that must be reachable without a session. Everything else is gated.
 * - `/`           → just redirects to /map (which IS gated), so let it pass.
 * - `/login`      → the auth screen.
 * - `/auth/*`     → OAuth/email bridge pages (callback, confirm-email,
 *                   forgot-password, reset-password). Each handles its own
 *                   session/recovery requirements internally.
 */
function isPublicPath(pathname: string): boolean {
  if (pathname === "/") return true;
  if (pathname === "/login") return true;
  if (pathname.startsWith("/auth/")) return true;
  return false;
}

/** Copy any auth cookies set during session refresh onto a redirect response. */
function carryCookies(from: NextResponse, to: NextResponse): NextResponse {
  from.cookies.getAll().forEach((cookie) => to.cookies.set(cookie));
  return to;
}

export async function proxy(request: NextRequest) {
  // Base response — gets mutated by Supabase when it refreshes the session.
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  // Without credentials there's nothing to validate — fail open so the app
  // still renders (the browser client will surface the misconfig).
  if (!url || !anonKey) return response;

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  // IMPORTANT: do not run logic between createServerClient and getUser().
  // getUser() validates the JWT against the Auth server and refreshes it,
  // writing fresh cookies via setAll above. Skipping it (or inserting work
  // here) can desync the session and randomly log users out.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // Unauthenticated → bounce to login, remembering where they wanted to go.
  if (!user && !isPublicPath(pathname)) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.search = "";
    redirectUrl.searchParams.set("next", pathname);
    return carryCookies(response, NextResponse.redirect(redirectUrl));
  }

  // Already authenticated and sitting on /login → send them in.
  if (user && pathname === "/login") {
    const next = request.nextUrl.searchParams.get("next") || "/map";
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = next.startsWith("/") ? next : "/map";
    redirectUrl.search = "";
    return carryCookies(response, NextResponse.redirect(redirectUrl));
  }

  return response;
}

export const config = {
  // Run on everything except static assets and image files.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
