"use client";

import { supabaseBrowser } from "@/services/supabase/browser";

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
}) {
  const supabase = supabaseBrowser();
  const { email, password, name, age } = params;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name, age },
    },
  });
  if (error) throw error;
  return data;
}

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

