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
      emailRedirectTo: `${window.location.origin}/auth/callback?next=/map`,
    },
  });
  if (error) throw error;

  // Supabase hides "email already registered" by returning a fake user with
  // an empty identities array (and no session). Surfacing this lets the UI
  // offer login / password reset instead of pretending the signup worked.
  const alreadyRegistered =
    !!data.user && (data.user.identities?.length ?? 0) === 0;
  const needsConfirmation = !data.session && !!data.user && !alreadyRegistered;
  return { ...data, needsConfirmation, alreadyRegistered };
}

export async function resendConfirmationEmail(email: string) {
  const supabase = supabaseBrowser();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${window.location.origin}/auth/callback?next=/map`,
    },
  });
  if (error) throw error;
}

export async function requestPasswordReset(email: string) {
  const supabase = supabaseBrowser();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
  });
  if (error) throw error;
}

export async function updatePassword(newPassword: string) {
  const supabase = supabaseBrowser();
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}
