"use client";

import { getIdentityProviders, signInWithGoogle, signOut, updatePassword } from "@/services/auth";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/hooks/useToast";
import { AUTH_PROVIDER_EMAIL, AUTH_PROVIDER_GOOGLE } from "@/utils/constants";
import { AlertCircle, ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldAlert, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const PASSWORD_MIN_LENGTH = 8;

/** Gate state once a recovery session is present. */
type Gate = "checking" | "blocked" | "form";

/**
 * Brand glyph for the white "Entrar con Google" button. Mirrors the glyph in
 * AuthPanel so the action reads as the familiar Google button.
 */
function GoogleGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="m6.306 14.691 6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238A11.91 11.91 0 0 1 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303a12.04 12.04 0 0 1-4.087 5.571l.003-.002 6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z"
      />
    </svg>
  );
}

/** Shared brand lockup used across the auth bridge pages. */
function BrandHeader() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
        <img src="/Logo.svg" alt="GoalCall" className="h-9 w-9 object-contain" />
      </div>
      <div>
        <div className="font-label text-[10px] uppercase tracking-[0.3em] text-outline">
          GoalCall / Madrid
        </div>
        <div className="mt-1 font-headline text-3xl font-black uppercase tracking-tighter">
          <span className="text-on-surface">Goal</span>
          <span className="text-primary">Call</span>
        </div>
      </div>
    </div>
  );
}

function AuthBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <div className="auth-orb auth-orb-primary -top-40 -left-32 h-[460px] w-[460px]" />
      <div className="auth-orb auth-orb-secondary -bottom-48 -right-24 h-[420px] w-[420px]" />
    </div>
  );
}

export default function ResetPasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { session, loading } = useSession();

  const [gate, setGate] = useState<Gate>("checking");
  const [leaving, setLeaving] = useState(false);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The reset link lands on /auth/callback which exchanges the code and
  // forwards here. Once a recovery session exists we inspect the user's
  // identities: an account whose only identity is Google OAuth has no password
  // and must not be given one through this flow (that would silently add a
  // password credential next to the SSO identity). Such users are blocked and
  // sent back to Google. If someone opens this page cold (no recovery session),
  // bounce them to forgot-password so they can request a fresh link.
  useEffect(() => {
    // While intentionally signing out to leave the page, do nothing so we don't
    // bounce to forgot-password before our own redirect lands.
    if (loading || leaving) return;
    if (!session) {
      router.replace("/auth/forgot-password");
      return;
    }

    let cancelled = false;
    setGate("checking");
    (async () => {
      let providers: string[];
      try {
        providers = await getIdentityProviders();
      } catch {
        // If identities can't be read, fail open to the normal form rather than
        // locking a legitimate email user out of their own password reset.
        if (!cancelled) setGate("form");
        return;
      }
      if (cancelled) return;
      const hasEmail = providers.includes(AUTH_PROVIDER_EMAIL);
      const hasGoogle = providers.includes(AUTH_PROVIDER_GOOGLE);
      setGate(!hasEmail && hasGoogle ? "blocked" : "form");
    })();

    return () => {
      cancelled = true;
    };
  }, [loading, session, router, leaving]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(`Mínimo ${PASSWORD_MIN_LENGTH} caracteres.`);
      return;
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setBusy(true);
    try {
      await updatePassword(password);
      showToast("Contraseña actualizada. Bienvenido de vuelta.", "success", 2500);
      window.location.assign("/map");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No pudimos actualizar la contraseña.";
      setError(msg);
      showToast(msg, "error", 4000);
      setBusy(false);
    }
  }

  // Block screen: close the recovery session, then send the user to Google.
  async function onUseGoogle() {
    if (leaving) return;
    setLeaving(true);
    try {
      await signOut();
    } catch {
      // Ignore — we still want to hand the user off to Google.
    }
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "No pudimos abrir Google.";
      showToast(msg, "error", 4000);
      setLeaving(false);
    }
  }

  // Block screen: close the recovery session before returning to login so the
  // user isn't left in a half-authenticated state.
  async function onBackToLogin() {
    if (leaving) return;
    setLeaving(true);
    try {
      await signOut();
    } catch {
      // Ignore — navigate to login regardless.
    }
    router.replace("/login");
  }

  // Loading / redirecting / inspecting identities.
  if (loading || !session || gate === "checking") {
    return (
      <main className="relative isolate flex min-h-dvh w-full items-center justify-center bg-surface px-5 py-10 text-on-surface">
        <AuthBackdrop />
        <div className="auth-card w-[min(420px,92vw)] rounded-[28px] px-6 py-7">
          <div className="flex items-center gap-3 text-primary">
            <Loader2 size={18} className="animate-spin" />
            <span className="font-label text-[11px] uppercase tracking-[0.24em]">
              Comprobando enlace...
            </span>
          </div>
        </div>
      </main>
    );
  }

  // OAuth-only (Google) account — no password to reset.
  if (gate === "blocked") {
    return (
      <main className="relative isolate flex min-h-dvh w-full items-center justify-center bg-surface px-5 py-10 text-on-surface">
        <AuthBackdrop />

        <div className="auth-card w-[min(480px,92vw)] rounded-[28px] px-6 py-7 sm:px-8 sm:py-9">
          <BrandHeader />

          <div className="mt-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/25 bg-primary/[0.08] text-primary">
            <ShieldAlert size={28} />
          </div>

          <h2 className="mt-5 font-headline text-[32px] font-black uppercase leading-[0.9] tracking-tighter">
            Esta cuenta
            <br />
            usa Google
          </h2>

          <p className="mt-3 font-body text-sm text-on-surface-variant">
            Tu cuenta no tiene contraseña: entra siempre con Google. Por
            seguridad, no creamos una contraseña desde este enlace.
          </p>

          <button
            type="button"
            onClick={onUseGoogle}
            disabled={leaving}
            className="auth-google-btn group mt-6 flex w-full items-center justify-center gap-3 rounded-[18px] bg-white px-6 py-4 font-headline text-sm font-bold uppercase tracking-tight text-[#0e0e0e] shadow-[0_10px_30px_-14px_rgba(255,255,255,0.5)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-12px_rgba(255,255,255,0.65)] active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
          >
            {leaving ? <Loader2 size={20} className="animate-spin" /> : <GoogleGlyph size={20} />}
            <span>{leaving ? "Conectando..." : "Entrar con Google"}</span>
          </button>

          <button
            type="button"
            onClick={onBackToLogin}
            disabled={leaving}
            className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[18px] py-3 font-label text-[11px] font-bold uppercase tracking-[0.2em] text-on-surface-variant transition-colors hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ArrowLeft size={14} />
            <span>Volver a login</span>
          </button>
        </div>
      </main>
    );
  }

  // gate === "form" — account has an email/password identity: set new password.
  return (
    <main className="relative isolate flex min-h-dvh w-full items-center justify-center bg-surface px-5 py-10 text-on-surface">
      <AuthBackdrop />

      <div className="auth-card w-[min(480px,92vw)] rounded-[28px] px-6 py-7 sm:px-8 sm:py-9">
        <BrandHeader />

        <div className="mt-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/25 bg-primary/[0.08] text-primary">
          <ShieldCheck size={28} />
        </div>

        <h2 className="mt-5 font-headline text-[32px] font-black uppercase leading-[0.9] tracking-tighter">
          Nueva
          <br />
          contraseña
        </h2>

        <p className="mt-3 font-body text-sm text-on-surface-variant">
          Crea una contraseña que recuerdes. Debe tener al menos
          {" "}
          {PASSWORD_MIN_LENGTH} caracteres.
        </p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div className="auth-field group relative h-[60px] overflow-hidden rounded-[16px]">
            <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-on-surface-variant/80 transition-colors duration-200 group-focus-within:text-primary">
              <Lock size={18} />
            </span>
            <input
              type={showPw ? "text" : "password"}
              name="password"
              required
              disabled={busy}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder=" "
              className="peer relative z-[1] h-full w-full bg-transparent pl-12 pt-5 pb-1 font-body text-base text-on-surface caret-primary transition-colors duration-200 placeholder:text-transparent focus:outline-none disabled:opacity-60"
              style={{ paddingRight: "3rem" }}
            />
            <label className="pointer-events-none absolute left-12 top-1/2 z-[2] -translate-y-1/2 font-label text-sm text-on-surface-variant/85 transition-all duration-200 peer-focus:top-[10px] peer-focus:translate-y-0 peer-focus:text-[9px] peer-focus:font-bold peer-focus:uppercase peer-focus:tracking-[0.24em] peer-focus:text-primary peer-[:not(:placeholder-shown)]:top-[10px] peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[9px] peer-[:not(:placeholder-shown)]:font-bold peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-[0.24em] peer-[:not(:placeholder-shown)]:text-on-surface-variant">
              Nueva contraseña
            </label>
            <div className="absolute right-2.5 top-1/2 z-10 -translate-y-1/2">
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                disabled={busy}
                aria-label={showPw ? "Ocultar contraseña" : "Mostrar contraseña"}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-on-surface-variant transition-colors hover:bg-white/5 hover:text-on-surface"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="auth-field group relative h-[60px] overflow-hidden rounded-[16px]">
            <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-on-surface-variant/80 transition-colors duration-200 group-focus-within:text-primary">
              <Lock size={18} />
            </span>
            <input
              type={showPw ? "text" : "password"}
              name="confirm"
              required
              disabled={busy}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder=" "
              className="peer relative z-[1] h-full w-full bg-transparent pl-12 pr-4 pt-5 pb-1 font-body text-base text-on-surface caret-primary transition-colors duration-200 placeholder:text-transparent focus:outline-none disabled:opacity-60"
            />
            <label className="pointer-events-none absolute left-12 top-1/2 z-[2] -translate-y-1/2 font-label text-sm text-on-surface-variant/85 transition-all duration-200 peer-focus:top-[10px] peer-focus:translate-y-0 peer-focus:text-[9px] peer-focus:font-bold peer-focus:uppercase peer-focus:tracking-[0.24em] peer-focus:text-primary peer-[:not(:placeholder-shown)]:top-[10px] peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[9px] peer-[:not(:placeholder-shown)]:font-bold peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-[0.24em] peer-[:not(:placeholder-shown)]:text-on-surface-variant">
              Repite la contraseña
            </label>
          </div>

          {error && (
            <div className="auth-error-in flex items-start gap-3 rounded-[16px] border border-error/30 bg-error/[0.08] p-3.5">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-error" />
              <div>
                <div className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-error">
                  Error
                </div>
                <div className="mt-0.5 font-body text-sm text-on-surface">{error}</div>
              </div>
            </div>
          )}

          <button
            disabled={busy}
            className="cta-primary mt-2 flex w-full items-center justify-center gap-3 rounded-[20px] py-5 font-headline text-base font-black uppercase tracking-tight disabled:cursor-not-allowed"
          >
            {busy ? (
              <>
                <Loader2 size={20} className="animate-spin" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <span>Guardar y entrar</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 font-body text-xs text-outline">
          Después de guardar entrarás directamente al mapa.
        </p>
      </div>
    </main>
  );
}
