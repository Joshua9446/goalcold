"use client";

import { useSession } from "@/hooks/useSession";
import { ensureUserProfile } from "@/services/users";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Thin client-side auth layer for the (main) route group.
 *
 * Primary route protection is now server-side in `proxy.ts`: it validates the
 * Supabase session cookie and redirects to /login BEFORE any page renders. By
 * the time this mounts the user is already authenticated, so we render children
 * straight away — no loading panel, no flash. (Auth for data calls is also
 * cookie-driven, so queries work immediately regardless of React state.)
 *
 * This component only:
 *   1. Backfills the profile row if missing — the DB trigger creates it on
 *      signup; this covers legacy/edge cases. See `ensureUserProfile`.
 *   2. Keeps a client-side fallback redirect to /login for the rare case the
 *      session is gone on the client (e.g. cookie cleared mid-visit). With the
 *      proxy in place this should almost never fire.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { session, loading } = useSession();

  useEffect(() => {
    if (!loading && session) {
      ensureUserProfile().catch((e) => console.warn("ensureUserProfile failed", e));
    }
  }, [loading, session]);

  useEffect(() => {
    if (!loading && !session) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, session, router, pathname]);

  return <>{children}</>;
}
