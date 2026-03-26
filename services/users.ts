"use client";

import { supabaseBrowser } from "@/services/supabase/browser";

export async function ensureUserProfile() {
  const supabase = supabaseBrowser();
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();
  if (userErr) throw userErr;
  if (!user) return null;

  const name =
    (user.user_metadata?.name as string | undefined) ??
    (user.user_metadata?.full_name as string | undefined) ??
    user.email?.split("@")[0] ??
    "Jugador";
  const ageRaw = user.user_metadata?.age;
  const age = typeof ageRaw === "number" ? ageRaw : Number(ageRaw);

  const { data, error } = await supabase
    .from("users")
    .upsert(
      {
        id: user.id,
        email: user.email,
        name,
        age: Number.isFinite(age) ? age : null,
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (error) throw error;
  return data;
}

