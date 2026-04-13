"use client";

import { USER_AGE_MIN, USER_AGE_MAX, MADRID_DISTRICTS } from "@/utils/constants";
import { signInWithEmail, signInWithGoogle, signUpWithEmail } from "@/services/auth";
import { useToast } from "@/hooks/useToast";
import { ArrowRight, MapPin, TimerReset, Users } from "lucide-react";
import { useState } from "react";

type Mode = "login" | "register";

export function AuthPanel() {
  const { showToast } = useToast();
  const [next] = useState(() => {
    if (typeof window === "undefined") return "/map";
    return new URLSearchParams(window.location.search).get("next") || "/map";
  });

  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onGoogle() {
    setError(null);
    setBusy(true);
    try {
      showToast("Iniciando sesion con Google...", "info");
      await signInWithGoogle();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Error con Google";
      setError(msg);
      showToast(msg, "error", 4000);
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
      const district = String(formData.get("district") || "").trim();

      if (!email || !password) throw new Error("Email y contraseña son obligatorios");

      if (mode === "login") {
        showToast("Iniciando sesion...", "info");
        await signInWithEmail(email, password);
        showToast("Bienvenido a GoalCall", "success", 2000);
        window.location.assign(next);
      } else {
        if (!name) throw new Error("Nombre obligatorio");
        if (!Number.isFinite(age) || age < 10 || age > 80) throw new Error("Edad invalida");
        showToast("Creando tu cuenta...", "info");
        await signUpWithEmail({ email, password, name, age, district });
        showToast("Cuenta creada. Bienvenido", "success", 2000);
        window.location.assign(next);
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Error";
      setError(msg);
      showToast(msg, "error", 4000);
      setBusy(false);
    }
  }

  return (
    <main className="min-h-dvh w-full bg-surface px-6 py-10 text-on-surface">
      <div className="mx-auto grid min-h-[calc(100dvh-5rem)] w-full max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <section className="hidden lg:block">
          <div className="max-w-xl">
            <div className="mb-6 inline-flex items-center gap-3 rounded-full border border-primary/20 bg-primary/10 px-4 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-primary animate-pulse" />
              <span className="font-label text-[10px] uppercase tracking-[0.28em] text-primary">
                Pickup Football / Madrid
              </span>
            </div>

            <div className="mb-8 flex items-center gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-[28px] border border-primary/20 bg-primary/10 shadow-[0_0_40px_-16px_rgba(142,255,113,0.9)]">
                <img src="/Logo.svg" alt="GoalCall Logo" className="h-16 w-16 object-contain" />
              </div>
              <div>
                <h1 className="font-headline text-7xl font-black uppercase leading-[0.85] tracking-tighter text-primary">
                  GOALCALL
                </h1>
                <p className="mt-2 font-label text-xs uppercase tracking-[0.35em] text-on-surface-variant">
                  Where can I play right now?
                </p>
              </div>
            </div>

            <h2 className="max-w-lg font-headline text-6xl font-black uppercase leading-[0.9] tracking-tighter">
              Mira que pista se esta llenando y sal a jugar.
            </h2>
            <p className="mt-5 max-w-lg font-body text-lg leading-relaxed text-on-surface-variant">
              Entra, abre el mapa y encuentra en segundos donde se esta moviendo la gente.
              GoalCall esta pensado para decidir rapido, sin chats eternos ni organizacion pesada.
            </p>

            <div className="mt-8 grid gap-3">
              {[
                { icon: MapPin, title: "Mapa en vivo", text: "Detecta donde hay movimiento real en Madrid." },
                { icon: Users, title: "Senal social", text: "Ve cuantos jugadores van y que ambiente te espera." },
                { icon: TimerReset, title: "Decision rapida", text: "De la calle a la pista en menos de un minuto." },
              ].map((item) => (
                <div key={item.title} className="stadium-panel flex items-start gap-4 rounded-[22px] px-4 py-4">
                  <div className="mt-0.5 flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <item.icon size={20} />
                  </div>
                  <div>
                    <div className="font-headline text-lg font-black uppercase">{item.title}</div>
                    <div className="mt-1 font-body text-sm text-on-surface-variant">{item.text}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="w-full max-w-md justify-self-center lg:max-w-lg">
          <div className="mb-10 text-center lg:hidden">
            <div className="inline-flex h-20 w-20 items-center justify-center mb-6">
              <img src="/Logo.svg" alt="GoalCall Logo" className="w-full h-full" />
            </div>
            <h1 className="font-headline mb-2 text-6xl font-black uppercase leading-[0.85] tracking-tighter md:text-7xl">
              GOALCALL
            </h1>
            <p className="font-label text-xs uppercase tracking-widest text-primary">Madrid Urban League</p>
          </div>

          <div className="stadium-panel rounded-[28px] px-5 py-6 sm:px-8 sm:py-8">
            {mode === "register" && (
              <div className="mb-10 grid grid-cols-3 gap-4">
                {[
                  { icon: "location_on", label: "Ubicacion" },
                  { icon: "groups", label: "Comunidad" },
                  { icon: "flash_on", label: "En Vivo" },
                ].map((feat) => (
                  <div key={feat.label} className="text-center">
                    <div className="mb-2 flex items-center justify-center bg-surface-container-low p-4 border-2 border-primary/10 rounded-[18px]">
                      <span className="material-symbols-outlined text-2xl text-primary">{feat.icon}</span>
                    </div>
                    <span className="font-label text-xs uppercase tracking-widest text-outline">{feat.label}</span>
                  </div>
                ))}
              </div>
            )}

            <div className="mb-10">
              <h2 className="mb-3 font-headline text-5xl font-black uppercase leading-[0.85] tracking-tighter md:text-6xl">
                {mode === "login" ? (
                  <>
                    Entra al
                    <br />
                    Circuito
                  </>
                ) : (
                  <>
                    Unete a
                    <br />
                    Las Pistas
                  </>
                )}
              </h2>
              <p className="font-label text-xs uppercase tracking-widest text-primary">
                {mode === "login" ? "Vuelve a jugar con tu comunidad" : "Crea tu cuenta en Madrid"}
              </p>
              <p className="mt-3 font-body text-sm text-on-surface-variant">
                {mode === "login"
                  ? "Entra y mira en segundos donde se esta armando el siguiente partido."
                  : "Te pedimos solo lo justo para enseñarte pistas, gente y actividad relevante."}
              </p>
            </div>

            <button
              disabled={busy}
              onClick={onGoogle}
              className="mb-8 flex w-full items-center justify-center gap-3 border-2 border-outline-variant/20 bg-surface-container-low px-6 py-4 transition-colors hover:bg-surface-container active:scale-95 disabled:opacity-50 rounded-[20px]"
            >
              <span className="material-symbols-outlined">login</span>
              <span className="font-headline text-sm font-bold uppercase tracking-tight">
                {busy ? "Preparando acceso..." : "Continuar con Google"}
              </span>
            </button>

            <div className="relative mb-8 flex items-center">
              <div className="flex-grow h-px bg-outline-variant/20" />
              <span className="px-4 font-label text-[10px] uppercase tracking-widest text-outline">O Email</span>
              <div className="flex-grow h-px bg-outline-variant/20" />
            </div>

            <form action={onSubmit} className="space-y-6">
              {mode === "register" && (
                <>
                  <div>
                    <label className="mb-2 block font-label text-xs uppercase tracking-widest text-primary">Nombre</label>
                    <input
                      name="name"
                      required
                      disabled={busy}
                      className="w-full rounded-[18px] border-2 border-outline-variant/20 bg-surface-container-low p-4 font-headline font-bold uppercase placeholder-outline-variant/40 transition-colors focus:border-primary focus:outline-none"
                      placeholder="Tu nombre"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-2 block font-label text-xs uppercase tracking-widest text-primary">Edad</label>
                      <input
                        name="age"
                        required
                        disabled={busy}
                        type="number"
                        min={USER_AGE_MIN}
                        max={USER_AGE_MAX}
                        className="w-full rounded-[18px] border-2 border-outline-variant/20 bg-surface-container-low p-4 font-headline font-bold placeholder-outline-variant/40 transition-colors focus:border-primary focus:outline-none"
                        placeholder="25"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block font-label text-xs uppercase tracking-widest text-primary">Distrito</label>
                      <select
                        name="district"
                        disabled={busy}
                        defaultValue={MADRID_DISTRICTS[0]?.code ?? ""}
                        className="w-full rounded-[18px] border-2 border-outline-variant/20 bg-surface-container-low p-4 font-headline font-bold uppercase transition-colors focus:border-primary focus:outline-none"
                      >
                        {MADRID_DISTRICTS.map((d) => (
                          <option key={d.code} value={d.code}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="mb-2 block font-label text-xs uppercase tracking-widest text-primary">Email</label>
                <input
                  name="email"
                  required
                  disabled={busy}
                  type="email"
                  className="w-full rounded-[18px] border-2 border-outline-variant/20 bg-surface-container-low p-4 font-body placeholder-outline-variant/40 transition-colors focus:border-primary focus:outline-none"
                  placeholder="jugador@goalcall.com"
                />
              </div>

              <div>
                <label className="mb-2 block font-label text-xs uppercase tracking-widest text-primary">Contraseña</label>
                <input
                  name="password"
                  required
                  disabled={busy}
                  type="password"
                  className="w-full rounded-[18px] border-2 border-outline-variant/20 bg-surface-container-low p-4 font-body placeholder-outline-variant/40 transition-colors focus:border-primary focus:outline-none"
                  placeholder="••••••••"
                />
              </div>

              {mode === "register" && (
                <div className="flex items-start gap-3">
                  <input type="checkbox" required className="mt-1" />
                  <label className="font-body text-xs text-outline-variant">
                    Acepto los <span className="font-bold text-primary">terminos de servicio</span> y la{" "}
                    <span className="font-bold text-primary">politica de privacidad</span>
                  </label>
                </div>
              )}

              {error && (
                <div className="rounded-[18px] border-2 border-error/30 bg-error/10 p-4">
                  <div className="mb-1 font-label text-[10px] uppercase tracking-widest text-error">Error</div>
                  <div className="font-body text-sm text-on-surface">{error}</div>
                </div>
              )}

              <button
                disabled={busy}
                className="mt-8 flex w-full items-center justify-center gap-3 rounded-[20px] bg-gradient-to-br from-primary to-primary-container p-5 font-headline text-lg font-black uppercase tracking-tight text-on-primary transition-all active:scale-95 disabled:opacity-50"
              >
                <span>{busy ? "Procesando..." : mode === "login" ? "Entrar al Circuito" : "Crear Cuenta"}</span>
                {!busy && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="mt-8 border-t border-outline-variant/10 py-6 text-center">
              {mode === "login" ? (
                <p className="font-body text-sm text-outline-variant">
                  ¿Eres nuevo en GoalCall?{" "}
                  <button
                    onClick={() => setMode("register")}
                    className="border-b-2 border-primary text-xs font-bold uppercase tracking-widest text-primary transition-colors hover:border-primary/80"
                  >
                    Crear cuenta
                  </button>
                </p>
              ) : (
                <p className="font-body text-sm text-outline-variant">
                  ¿Ya tienes cuenta?{" "}
                  <button
                    onClick={() => setMode("login")}
                    className="border-b-2 border-primary text-xs font-bold uppercase tracking-widest text-primary transition-colors hover:border-primary/80"
                  >
                    Entrar
                  </button>
                </p>
              )}
            </div>
          </div>

          <div className="mt-6 flex w-full items-center justify-between text-center opacity-50">
            <div className="flex-1 font-label text-[9px] uppercase tracking-[0.3em]">v0.1.0</div>
            <div className="flex flex-1 items-center justify-center gap-1 font-label text-[9px] uppercase tracking-[0.3em]">
              <span className="h-2 w-2 rounded-full bg-secondary animate-pulse" />
              Live Madrid
            </div>
            <div className="flex-1 text-right font-label text-[9px] uppercase tracking-[0.3em]">2026</div>
          </div>
        </div>
      </div>
    </main>
  );
}
