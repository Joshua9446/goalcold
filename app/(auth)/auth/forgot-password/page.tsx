"use client";

import { requestPasswordReset } from "@/services/auth";
import { useToast } from "@/hooks/useToast";
import { ArrowLeft, CheckCircle2, Loader2, Lock, Mail, RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const RESEND_COOLDOWN_SECONDS = 60;

export default function ForgotPasswordPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const fromUrl = new URLSearchParams(window.location.search).get("email") || "";
    if (fromUrl) setEmail(fromUrl);
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      showToast("Introduce tu email", "error", 3000);
      return;
    }
    if (cooldown > 0 || busy) return;
    setBusy(true);
    try {
      await requestPasswordReset(trimmed);
      setSent(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      showToast("Si la cuenta existe, te enviamos un enlace.", "success", 3500);
    } catch (err) {
      // Anti-enumeration: never reveal whether the email exists.
      // Even on errors, show the generic success state so attackers
      // cannot probe for registered accounts.
      const raw = err instanceof Error ? err.message : String(err);
      const isRateLimit = /rate.?limit|too many/i.test(raw);
      if (isRateLimit) {
        showToast("Demasiados intentos. Espera unos minutos.", "error", 4000);
      } else {
        setSent(true);
        setCooldown(RESEND_COOLDOWN_SECONDS);
        showToast("Si la cuenta existe, te enviamos un enlace.", "success", 3500);
      }
    } finally {
      setBusy(false);
    }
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
          <Lock size={28} />
        </div>

        <h2 className="mt-5 font-headline text-[32px] font-black uppercase leading-[0.9] tracking-tighter">
          Restablece
          <br />
          tu contraseña
        </h2>

        {!sent ? (
          <>
            <p className="mt-3 font-body text-sm text-on-surface-variant">
              Introduce tu email y te enviaremos un enlace para crear una
              contraseña nueva.
            </p>

            <form onSubmit={onSubmit} className="mt-6 space-y-4">
              <div className="auth-field group relative h-[60px] overflow-hidden rounded-[16px]">
                <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-on-surface-variant/80 transition-colors duration-200 group-focus-within:text-primary">
                  <Mail size={18} />
                </span>
                <input
                  type="email"
                  name="email"
                  required
                  disabled={busy}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder=" "
                  className="peer relative z-[1] h-full w-full bg-transparent pl-12 pr-4 pt-5 pb-1 font-body text-base text-on-surface caret-primary transition-colors duration-200 placeholder:text-transparent focus:outline-none disabled:opacity-60"
                />
                <label className="pointer-events-none absolute left-12 top-1/2 z-[2] -translate-y-1/2 font-label text-sm text-on-surface-variant/85 transition-all duration-200 peer-focus:top-[10px] peer-focus:translate-y-0 peer-focus:text-[9px] peer-focus:font-bold peer-focus:uppercase peer-focus:tracking-[0.24em] peer-focus:text-primary peer-[:not(:placeholder-shown)]:top-[10px] peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[9px] peer-[:not(:placeholder-shown)]:font-bold peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-[0.24em] peer-[:not(:placeholder-shown)]:text-on-surface-variant">
                  Email
                </label>
              </div>

              <button
                disabled={busy || cooldown > 0}
                className="cta-primary mt-2 flex w-full items-center justify-center gap-3 rounded-[20px] py-5 font-headline text-base font-black uppercase tracking-tight disabled:cursor-not-allowed"
              >
                {busy ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    <span>Enviando...</span>
                  </>
                ) : (
                  <span>Enviar enlace</span>
                )}
              </button>
            </form>
          </>
        ) : (
          <>
            <p className="mt-3 font-body text-sm text-on-surface-variant">
              Si existe una cuenta con ese email, te hemos enviado un enlace
              para restablecer la contraseña.
            </p>
            <div className="mt-2 rounded-[14px] bg-surface-container-low/80 px-4 py-3 font-body text-sm text-on-surface">
              {email}
            </div>
            <p className="mt-4 font-body text-sm text-on-surface-variant">
              Abre el email y haz clic en el enlace. Caduca en 1 hora.
            </p>

            <button
              type="button"
              onClick={() => {
                if (cooldown > 0 || busy) return;
                onSubmit({ preventDefault: () => {} } as React.FormEvent<HTMLFormElement>);
              }}
              disabled={busy || cooldown > 0}
              className="auth-google-btn mt-6 flex w-full items-center justify-center gap-3 rounded-[18px] bg-surface-container-high px-6 py-4 font-headline text-sm font-bold uppercase tracking-tight text-on-surface transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
            >
              {busy ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Enviando...</span>
                </>
              ) : (
                <>
                  {cooldown > 0 ? <CheckCircle2 size={18} className="text-primary" /> : <RotateCw size={18} />}
                  <span>{cooldown > 0 ? `Reenviar en ${cooldown}s` : "Reenviar enlace"}</span>
                </>
              )}
            </button>
          </>
        )}

        <Link
          href="/login"
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-[18px] py-3 font-label text-[11px] font-bold uppercase tracking-[0.2em] text-on-surface-variant hover:text-on-surface"
        >
          <ArrowLeft size={14} />
          <span>Volver a iniciar sesión</span>
        </Link>

        <p className="mt-4 font-body text-xs text-outline">
          ¿No te llega? Revisa tu carpeta de spam.
        </p>
      </div>
    </main>
  );
}
