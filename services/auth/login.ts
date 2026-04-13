"use client";

import { supabaseBrowser } from "@/lib/supabase";

export async function signInWithGoogle() {
  const supabase = supabaseBrowser();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/map`,
    },
  });
  if (error) throw error;
  return data;
}

export async function signInWithEmail(email: string, password: string) {
  const supabase = supabaseBrowser();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
}

export async function signUpWithEmail(params: {
  email: string;
  password: string;
  name: string;
  age: number;
  district?: string;
}) {
  const supabase = supabaseBrowser();
  const { email, password, name, age, district } = params;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name, age, district },
    },
  });
  if (error) throw error;
  return data;
}
