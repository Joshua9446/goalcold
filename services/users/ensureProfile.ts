"use client";

import { supabaseBrowser } from "@/lib/supabase";

/**
 * Ensure the signed-in user has a profile row in public.users.
 *
 * The DB trigger (`handle_new_auth_user`) creates this row on signup, so this
 * is a backfill safety net for legacy/edge cases. It is INSERT-ONLY: if a
 * profile already exists we return it untouched, so we never overwrite the
 * user's in-app edits (name, age, district) with stale auth-provider metadata
 * on every login.
 */
export async function ensureUserProfile() {
  const supabase = supabaseBrowser();
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();
  if (userErr) throw userErr;
  if (!user) return null;

  const { data: existing, error: readErr } = await supabase
    .from("users")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (readErr) throw readErr;
  if (existing) return existing;

  const name =
    (user.user_metadata?.name as string | undefined) ??
    (user.user_metadata?.full_name as string | undefined) ??
    user.email?.split("@")[0] ??
    "Jugador";
  const ageRaw = user.user_metadata?.age;
  const age = typeof ageRaw === "number" ? ageRaw : Number(ageRaw);

  const { data, error } = await supabase
    .from("users")
    .insert({
      id: user.id,
      email: user.email,
      name,
      age: Number.isFinite(age) ? age : null,
    })
    .select()
    .single();

  if (error) {
    // Lost a race (the trigger or another tab inserted it first) — return the
    // existing row instead of failing.
    const { data: row } = await supabase
      .from("users")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    if (row) return row;
    throw error;
  }
  return data;
}
