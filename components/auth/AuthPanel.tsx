"use client";

import { signInWithEmail, signInWithGoogle, signUpWithEmail } from "@/services/auth";
import { useMemo, useState } from "react";

type Mode = "login" | "register";

export function AuthPanel() {
  const [next] = useState(() => {
    if (typeof window === "undefined") return "/map";
    return new URLSearchParams(window.location.search).get("next") || "/map";
  });

  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const title = useMemo(
    () => (mode === "login" ? "Bienvenido a la pista" : "Crear cuenta"),
    [mode]
  );

  async function onGoogle() {
    setError(null);
    setBusy(true);
    try {
      await signInWithGoogle();
      // Supabase redirects externally; no local navigation needed
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error con Google");
      setBusy(false);
    }
  }

  async function onSubmit(formData: FormData) {
    setError(null);
    setBusy(true);
    try {
      const email = String(formData.get("email") || "").trim();
      const password = String(formData.get("password") || "");
      const name = String(formData.get("name") || "").trim();
      const age = Number(formData.get("age"));

      if (!email || !password) throw new Error("Email y contraseña son obligatorios");

      if (mode === "login") {
        await signInWithEmail(email, password);
        window.location.assign(next);
      } else {
        if (!name) throw new Error("Nombre obligatorio");
        if (!Number.isFinite(age) || age < 10 || age > 80) throw new Error("Edad inválida");
        await signUpWithEmail({ email, password, name, age });
        window.location.assign(next);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error");
      setBusy(false);
    }
  }

  return (
    <main className="relative min-h-dvh w-full flex flex-col md:flex-row items-stretch overflow-hidden">
      <div className="hidden md:flex relative w-1/2 bg-surface-container-lowest overflow-hidden items-center justify-center">
        <div className="relative z-10 p-12 max-w-xl">
          <h1 className="font-headline font-black text-7xl text-primary tracking-tighter leading-none mb-4">
            GOALCOLD
          </h1>
          <p className="font-label text-on-surface-variant text-lg tracking-widest uppercase">
            Barrio. Precisión. Pasión.
          </p>
          <div className="mt-12 space-y-4">
            <div className="flex items-center gap-4">
              <span className="w-12 h-[2px] bg-primary" />
              <span className="font-label text-xs text-primary tracking-[0.2em] uppercase">
                Madrid Urban League
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="w-12 h-[2px] bg-outline-variant" />
              <span className="font-label text-xs text-on-surface-variant tracking-[0.2em] uppercase">
                Sincronización en directo
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 md:px-20 bg-surface">
        <div className="md:hidden mb-10 flex flex-col items-center">
          <div className="w-12 h-12 bg-primary-container flex items-center justify-center stadium-glow">
            <span className="font-headline font-black text-on-primary-container text-xl">GC</span>
          </div>
          <h1 className="mt-3 font-headline font-black text-5xl text-primary tracking-tighter uppercase">
            GOALCOLD
          </h1>
        </div>

        <div className="w-full max-w-md space-y-10">
          <div className="space-y-2">
            <h2 className="font-headline text-4xl font-bold tracking-tight text-on-surface uppercase">
              {title}
            </h2>
            <p className="font-body text-on-surface-variant">
              Entra y marca dónde vas a jugar ahora.
            </p>
          </div>

          <button
            disabled={busy}
            onClick={onGoogle}
            className="w-full flex items-center justify-center gap-3 py-4 px-6 bg-surface-container-high hover:bg-surface-bright transition-all active:scale-[0.98] duration-100 disabled:opacity-50"
          >
            <span className="font-label text-sm uppercase tracking-widest font-bold">
              Entrar con Google
            </span>
          </button>

          <div className="relative flex items-center">
            <div className="flex-grow h-[1px] bg-surface-container-highest" />
            <span className="px-4 font-label text-[10px] uppercase text-outline tracking-widest">
              O EMAIL
            </span>
            <div className="flex-grow h-[1px] bg-surface-container-highest" />
          </div>

          <form action={onSubmit} className="space-y-6">
            {mode === "register" && (
              <>
                <div className="space-y-1">
                  <label className="font-label text-[10px] uppercase tracking-[0.2em] text-outline ml-1">
                    Nombre
                  </label>
                  <input
                    name="name"
                    required
                    disabled={busy}
                    className="w-full bg-surface-container-highest border-none focus:ring-1 focus:ring-primary text-on-surface font-body p-4 placeholder:text-outline-variant placeholder:uppercase"
                    placeholder="CARLOS"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-label text-[10px] uppercase tracking-[0.2em] text-outline ml-1">
                    Edad
                  </label>
                  <input
                    name="age"
                    required
                    disabled={busy}
                    type="number"
                    min={10}
                    max={80}
                    className="w-full bg-surface-container-highest border-none focus:ring-1 focus:ring-primary text-on-surface font-body p-4"
                    placeholder="24"
                  />
                </div>
              </>
            )}

            <div className="space-y-1">
              <label className="font-label text-[10px] uppercase tracking-[0.2em] text-outline ml-1">
                Email
              </label>
              <input
                name="email"
                required
                disabled={busy}
                type="email"
                className="w-full bg-surface-container-highest border-none focus:ring-1 focus:ring-primary text-on-surface font-body p-4 placeholder:text-outline-variant placeholder:uppercase"
                placeholder="JUGADOR@GOALCOLD.COM"
              />
            </div>

            <div className="space-y-1">
              <label className="font-label text-[10px] uppercase tracking-[0.2em] text-outline ml-1">
                Contraseña
              </label>
              <input
                name="password"
                required
                disabled={busy}
                type="password"
                className="w-full bg-surface-container-highest border-none focus:ring-1 focus:ring-primary text-on-surface font-body p-4"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="bg-error/10 border border-error/30 p-3">
                <div className="font-label text-[10px] uppercase tracking-widest text-error">
                  Error
                </div>
                <div className="font-body text-sm text-on-surface">{error}</div>
              </div>
            )}

            <div className="pt-2">
              <button
                disabled={busy}
                className="gradient-cta w-full py-5 flex items-center justify-center gap-3 active:scale-95 transition-all stadium-glow disabled:opacity-50"
              >
                <span className="font-headline font-black text-xl text-on-primary-container tracking-tighter uppercase">
                  {mode === "login" ? "Entrar al circuito" : "Crear cuenta"}
                </span>
              </button>
            </div>
          </form>

          <div className="text-center pt-2">
            {mode === "login" ? (
              <p className="font-body text-sm text-on-surface-variant">
                ¿Eres nuevo?
                <button
                  onClick={() => setMode("register")}
                  className="text-primary font-bold uppercase tracking-widest text-xs ml-2 border-b-2 border-primary/20 hover:border-primary transition-all"
                >
                  Crear cuenta
                </button>
              </p>
            ) : (
              <p className="font-body text-sm text-on-surface-variant">
                ¿Ya tienes cuenta?
                <button
                  onClick={() => setMode("login")}
                  className="text-primary font-bold uppercase tracking-widest text-xs ml-2 border-b-2 border-primary/20 hover:border-primary transition-all"
                >
                  Entrar
                </button>
              </p>
            )}
          </div>
        </div>

        <div className="mt-auto w-full max-w-md flex justify-between items-center opacity-40 pt-10">
          <div className="font-label text-[9px] uppercase tracking-[0.3em]">v0.1.0 / MADRID</div>
          <div className="font-label text-[9px] uppercase tracking-[0.3em] flex items-center gap-2">
            <span className="w-2 h-2 bg-primary animate-pulse" />
            live
          </div>
        </div>
      </div>
    </main>
  );
}

