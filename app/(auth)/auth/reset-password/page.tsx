"use client";

import { updatePassword } from "@/services/auth";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/hooks/useToast";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const PASSWORD_MIN_LENGTH = 8;

export default function ResetPasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { session, loading } = useSession();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The reset link lands on /auth/callback which exchanges the code and
  // forwards here. If someone opens this page cold (no recovery session),
  // bounce them to forgot-password so they can request a fresh link.
  useEffect(() => {
    if (loading) return;
    if (!session) {
      router.replace("/auth/forgot-password");
    }
  }, [loading, session, router]);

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

  if (loading || !session) {
    return (
      <main className="relative isolate flex min-h-dvh w-full items-center justify-center bg-surface px-5 py-10 text-on-surface">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="auth-orb auth-orb-primary -top-40 -left-32 h-[460px] w-[460px]" />
          <div className="auth-orb auth-orb-secondary -bottom-48 -right-24 h-[420px] w-[420px]" />
        </div>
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

  return (
    <main className="relative isolate flex min-h-dvh w-full items-center justify-center bg-surface px-5 py-10 text-on-surface">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="auth-orb auth-orb-primary -top-40 -left-32 h-[460px] w-[460px]" />
        <div className="auth-orb auth-orb-secondary -bottom-48 -right-24 h-[420px] w-[420px]" />
      </div>

      <div className="auth-card w-[min(480px,92vw)] rounded-[28px] px-6 py-7 sm:px-8 sm:py-9">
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
