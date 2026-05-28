"use client";

import { supabaseBrowser } from "@/lib/supabase";
import { AUTH_PROVIDER_GOOGLE, FORCE_ACCOUNT_CHOOSER_KEY } from "@/utils/constants";

export async function signInWithGoogle() {
  const supabase = supabaseBrowser();

  // Frictionless by default: Google auto-selects the active account. But if the
  // user just signed out, force the account chooser so they can switch accounts.
  // (Flag is set by signOut and consumed here, exactly once.)
  let forceChooser = false;
  if (typeof window !== "undefined") {
    forceChooser = window.localStorage.getItem(FORCE_ACCOUNT_CHOOSER_KEY) === "1";
    if (forceChooser) window.localStorage.removeItem(FORCE_ACCOUNT_CHOOSER_KEY);
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: AUTH_PROVIDER_GOOGLE,
    options: {
      // Route through /auth/callback (unprotected) so the PKCE code is
      // exchanged for a session BEFORE landing on /map. Redirecting straight
      // to /map races AuthGate, which bounces to /login while the code is
      // still unexchanged — and loses the ?code in the process. This matches
      // the email confirm / password reset flows.
      redirectTo: `${window.location.origin}/auth/callback?next=/map`,
      ...(forceChooser ? { queryParams: { prompt: "select_account" } } : {}),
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
