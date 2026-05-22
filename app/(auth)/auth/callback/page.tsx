"use client";

import { supabaseBrowser } from "@/lib/supabase";
import { AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

type Status = "verifying" | "error";

export default function AuthCallbackPage() {
  const [status, setStatus] = useState<Status>("verifying");
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    const supabase = supabaseBrowser();
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next") || "/map";

    const errorDescription =
      params.get("error_description") ||
      new URLSearchParams(window.location.hash.replace(/^#/, "")).get(
        "error_description"
      );
    if (errorDescription) {
      setErrorMsg(decodeURIComponent(errorDescription).replace(/\+/g, " "));
      setStatus("error");
      return;
    }

    const code = params.get("code");

    async function run() {
      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else {
          const { data } = await supabase.auth.getSession();
          if (!data.session) {
            throw new Error(
              "No pudimos verificar tu enlace. Puede haber expirado."
            );
          }
        }
        window.location.replace(next);
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Error verificando";
        setErrorMsg(msg);
        setStatus("error");
      }
    }

    run();
  }, []);

  return (
    <main className="relative isolate flex min-h-dvh w-full items-center justify-center bg-surface px-5 py-10 text-on-surface">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="auth-orb auth-orb-primary -top-40 -left-32 h-[460px] w-[460px]" />
        <div className="auth-orb auth-orb-secondary -bottom-48 -right-24 h-[420px] w-[420px]" />
      </div>

      <div className="auth-card w-[min(460px,92vw)] rounded-[28px] px-6 py-7">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
            <img src="/Logo.svg" alt="GoalCall" className="h-9 w-9 object-contain" />
          </div>
          <div>
            <div className="font-label text-[10px] uppercase tracking-[0.3em] text-outline">
              GoalCall / Madrid
            </div>
            <div className="mt-1 font-headline text-3xl font-black uppercase tracking-tighter text-primary">
              {status === "verifying" ? "Verificando" : "No pudimos verificar"}
            </div>
          </div>
        </div>

        {status === "verifying" ? (
          <>
            <p className="mt-5 font-body text-sm text-on-surface-variant">
              Comprobando tu enlace de confirmación. Esto tarda un segundo.
            </p>
            <div className="mt-5 flex items-center gap-3 text-primary">
              <Loader2 size={18} className="animate-spin" />
              <span className="font-label text-[11px] uppercase tracking-[0.24em]">
                Activando cuenta...
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="mt-5 flex items-start gap-3 rounded-[16px] border border-error/30 bg-error/[0.08] p-3.5">
              <AlertCircle size={18} className="mt-0.5 shrink-0 text-error" />
              <div>
                <div className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-error">
                  Enlace inválido o expirado
                </div>
                <div className="mt-0.5 font-body text-sm text-on-surface">
                  {errorMsg}
                </div>
              </div>
            </div>

            <p className="mt-5 font-body text-sm text-on-surface-variant">
              Vuelve a iniciar sesión y pide un nuevo enlace si lo necesitas.
            </p>

            <Link
              href="/login"
              className="cta-primary mt-5 flex w-full items-center justify-center gap-3 rounded-[20px] py-4 font-headline text-base font-black uppercase tracking-tight"
            >
              Volver a login
            </Link>
          </>
        )}
      </div>
    </main>
  );
}
