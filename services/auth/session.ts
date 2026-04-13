"use client";

import { supabaseBrowser } from "@/lib/supabase";

export async function signOut() {
  const supabase = supabaseBrowser();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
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
