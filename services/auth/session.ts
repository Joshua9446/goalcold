"use client";

import { supabaseBrowser } from "@/lib/supabase";
import { FORCE_ACCOUNT_CHOOSER_KEY } from "@/utils/constants";

export async function signOut() {
  const supabase = supabaseBrowser();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
  // After an explicit sign-out, the next Google login should let the user pick
  // a different account instead of silently reusing the active Google session.
  if (typeof window !== "undefined") {
    window.localStorage.setItem(FORCE_ACCOUNT_CHOOSER_KEY, "1");
  }
}

export async function getCurrentUser() {
  const supabase = supabaseBrowser();
  const { data } = await supabase.auth.getUser();
  return data?.user;
}

export async function getCurrentSession() {
  const supabase = supabaseBrowser();
  const { data } = await supabase.auth.getSession();
  return data?.session;
}

/**
 * Distinct auth provider strings linked to the currently authenticated user,
 * e.g. ["email"], ["google"], or ["email", "google"].
 *
 * Reads the server-validated user (`getUser`) so the identity list is
 * authoritative — used to gate flows by how an account signs in (for example,
 * blocking password reset for an OAuth-only account). Returns an empty array
 * when there is no authenticated user.
 */
export async function getIdentityProviders(): Promise<string[]> {
  const user = await getCurrentUser();
  const identities = user?.identities ?? [];
  return Array.from(new Set(identities.map((identity) => identity.provider)));
}
