import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Server-side Supabase client for Route Handlers, Server Components and Server
 * Actions.
 *
 * Reads/writes the session through Next's cookie store, so it shares cookies
 * with the browser client (`lib/supabase.ts`) and the proxy. Crucially, this is
 * what lets the OAuth/email PKCE code exchange happen on the server: the browser
 * stores the code verifier in a cookie when the flow starts, and this client
 * reads that same cookie to complete `exchangeCodeForSession`.
 */
export async function supabaseServer() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component, where the cookie store is
            // read-only. Safe to ignore: the proxy refreshes the session
            // cookie on the next request.
          }
        },
      },
    }
  );
}
