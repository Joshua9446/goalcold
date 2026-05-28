import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabaseServer";

/**
 * OAuth / email auth callback (server-side).
 *
 * Every auth bridge (Google OAuth, email confirmation, password recovery)
 * redirects here with a PKCE `?code`. We exchange it for a session ON THE
 * SERVER using the @supabase/ssr server client, which reads the code-verifier
 * cookie the browser set when the flow began. Doing the exchange here — instead
 * of on a client page — means a single, race-free exchange and sidesteps the
 * "PKCE code verifier not found in storage" error. On success the session
 * cookies are written and we redirect to `next`; on failure we send the user
 * back to /login with a readable message.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");

  // Guard against open redirects: only same-origin relative paths.
  const nextParam = searchParams.get("next") ?? "/map";
  const next =
    nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/map";

  const providerError =
    searchParams.get("error_description") ?? searchParams.get("error");

  function failure(message: string) {
    return NextResponse.redirect(
      `${origin}/login?authError=${encodeURIComponent(message)}`
    );
  }

  if (providerError) {
    return failure(providerError);
  }
  if (!code) {
    return failure("Enlace inválido o expirado.");
  }

  const supabase = await supabaseServer();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return failure(error.message);
  }

  // Success: session cookies are set on the response. Respect the forwarded
  // host so redirects work behind Vercel's proxy in production.
  const forwardedHost = request.headers.get("x-forwarded-host");
  const isLocal = process.env.NODE_ENV === "development";
  if (!isLocal && forwardedHost) {
    return NextResponse.redirect(`https://${forwardedHost}${next}`);
  }
  return NextResponse.redirect(`${origin}${next}`);
}
