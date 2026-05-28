"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";

let _client: SupabaseClient | null = null;

/**
 * Browser Supabase client.
 *
 * Backed by `@supabase/ssr`'s `createBrowserClient`, so the session lives in
 * cookies (not localStorage) and is readable by the server — this is what lets
 * `middleware.ts` validate the session and gate protected routes before render.
 * The function signature is unchanged so every hook/service that calls
 * `supabaseBrowser()` keeps working as-is.
 */
export function supabaseBrowser(): SupabaseClient {
  if (_client) return _client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    // During Next build/prerender, client components can be evaluated in a non-browser
    // environment. Don't hard-crash the build; crash only when running in the browser.
    if (typeof window !== "undefined") {
      throw new Error(
        "Missing NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY"
      );
    }
  }

  _client = createBrowserClient(url ?? "http://localhost:54321", anonKey ?? "anon", {
    realtime: { params: { eventsPerSecond: 10 } },
  });

  return _client;
}
