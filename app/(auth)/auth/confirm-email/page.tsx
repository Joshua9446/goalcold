"use client";

import { resendConfirmationEmail } from "@/services/auth";
import { useToast } from "@/hooks/useToast";
import { ArrowRight, CheckCircle2, Loader2, Mail, RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

const RESEND_COOLDOWN_SECONDS = 60;

export default function ConfirmEmailPage() {
  const { showToast } = useToast();
  const [email, setEmail] = useState<string>("");
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const fromUrl = new URLSearchParams(window.location.search).get("email") || "";
    const fromStorage = window.sessionStorage.getItem("pending-confirmation-email") || "";
    setEmail(fromUrl || fromStorage);
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  async function onResend() {
    if (!email) {
      showToast("Falta el email. Vuelve a registrarte.", "error", 3500);
      return;
    }
    if (cooldown > 0 || resending) return;
    setResending(true);
    try {
      await resendConfirmationEmail(email);
      setSent(true);
      setCooldown(RESEND_COOLDOWN_SECONDS);
      showToast("Email reenviado. Revisa tu bandeja.", "success", 3000);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "No pudimos reenviar el email";
      showToast(msg, "error", 4000);
    } finally {
      setResending(false);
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
            <div className="mt-1 font-headline text-3xl font-black uppercase tracking-tighter text-primary">
              Confirma tu email
            </div>
          </div>
        </div>

        <div className="mt-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-primary/25 bg-primary/[0.08] text-primary">
          <Mail size={28} />
        </div>

        <h2 className="mt-5 font-headline text-[32px] font-black uppercase leading-[0.9] tracking-tighter">
          Te enviamos
          <br />
          un enlace
        </h2>

        <p className="mt-3 font-body text-sm text-on-surface-variant">
          Te mandamos un enlace de confirmación a:
        </p>
        <div className="mt-2 rounded-[14px] bg-surface-container-low/80 px-4 py-3 font-body text-sm text-on-surface">
          {email || "tu email"}
        </div>

        <p className="mt-4 font-body text-sm text-on-surface-variant">
          Haz clic en el enlace del email para activar tu cuenta. Hasta entonces
          no podrás entrar a la app.
        </p>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            onClick={onResend}
            disabled={resending || cooldown > 0 || !email}
            className="auth-google-btn flex w-full items-center justify-center gap-3 rounded-[18px] bg-surface-container-high px-6 py-4 font-headline text-sm font-bold uppercase tracking-tight text-on-surface transition-all duration-200 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0"
          >
            {resending ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                <span>Enviando...</span>
              </>
            ) : sent ? (
              <>
                <CheckCircle2 size={18} className="text-primary" />
                <span>
                  {cooldown > 0 ? `Reenviar en ${cooldown}s` : "Reenviar email"}
                </span>
              </>
            ) : (
              <>
                <RotateCw size={18} />
                <span>
                  {cooldown > 0 ? `Reenviar en ${cooldown}s` : "Reenviar email"}
                </span>
              </>
            )}
          </button>

          <Link
            href="/login"
            className="flex w-full items-center justify-center gap-2 rounded-[18px] py-3 font-label text-[11px] font-bold uppercase tracking-[0.2em] text-on-surface-variant hover:text-on-surface"
          >
            <span>Ya confirmé, ir a entrar</span>
            <ArrowRight size={14} />
          </Link>
        </div>

        <p className="mt-6 font-body text-xs text-outline">
          ¿No te llega? Revisa tu carpeta de spam. El enlace caduca en 24 horas.
        </p>
      </div>
    </main>
  );
}
