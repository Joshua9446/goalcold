"use client";

import { USER_AGE_MIN, USER_AGE_MAX, MADRID_DISTRICTS } from "@/utils/constants";
import {
  resendConfirmationEmail,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from "@/services/auth";
import { useToast } from "@/hooks/useToast";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  MapPin,
  RotateCw,
  Search,
  TimerReset,
  User as UserIcon,
  Users,
} from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
  type SVGProps,
} from "react";
import gsap from "gsap";

type Mode = "login" | "register";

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

type LucideIcon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

type FieldProps = {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  disabled?: boolean;
  autoComplete?: string;
  min?: number;
  max?: number;
  trailing?: ReactNode;
  icon?: LucideIcon;
  defaultValue?: string;
  value?: string;
  onChange?: (v: string) => void;
};

/**
 * GOALCALL brand lockup — wordmark + identity strip.
 * The brand-dot between GOAL and CALL is the signature element (live heartbeat).
 * The serial strip ("MADRID · №01 · EST. 2026 · LIVE") gives the wordmark
 * standalone identity, like a stamped streetwear/sports brand.
 */
function WordmarkLockup({ size, align = "left" }: { size: "lg" | "md"; align?: "left" | "center" }) {
  const wordmarkSize = size === "lg" ? "text-7xl" : "text-[56px]";
  const wordmarkRef = useRef<HTMLHeadingElement>(null);

  useLayoutEffect(() => {
    if (!wordmarkRef.current) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const ctx = gsap.context(() => {
      const letters = gsap.utils.toArray<HTMLElement>("[data-wm-letter]");
      const dot = wordmarkRef.current!.querySelector<HTMLElement>(".brand-dot");
      const allTargets = dot ? [...letters, dot] : letters;

      if (reduced) {
        gsap.set(allTargets, { y: 0, opacity: 1, scale: 1, filter: "none" });
        return;
      }

      // Intro — letters fly in from below with blur fade, finely staggered
      gsap.from(allTargets, {
        y: "0.6em",
        opacity: 0,
        scale: 0.78,
        filter: "blur(8px)",
        rotateX: -42,
        transformOrigin: "50% 100%",
        duration: 0.95,
        ease: "expo.out",
        stagger: { each: 0.055, from: "start" },
      });

      // Continuous breath — the whole wordmark inhales/exhales 2.6s,
      // very subtle (1 → 1.018 → 1). Starts after intro lands.
      gsap.to(wordmarkRef.current, {
        scale: 1.018,
        duration: 2.6,
        ease: "sine.inOut",
        yoyo: true,
        repeat: -1,
        delay: 1.1,
      });

      // Anticipation wiggle — every ~6s the wordmark trembles like a
      // wrapped gift box that can't contain what's inside. 3 quick
      // micro-rotations settling with elastic.
      const wiggle = gsap.timeline({ repeat: -1, repeatDelay: 5.4, delay: 2.2 });
      wiggle
        .to(wordmarkRef.current, { rotation: -1.1, duration: 0.09, ease: "power1.out" })
        .to(wordmarkRef.current, { rotation: 0.9, duration: 0.12, ease: "power1.inOut" })
        .to(wordmarkRef.current, { rotation: -0.5, duration: 0.10, ease: "power1.inOut" })
        .to(wordmarkRef.current, { rotation: 0, duration: 0.32, ease: "elastic.out(1, 0.45)" });

      // Looped wave — every ~6s a stadium-light ripple passes through.
      // Each letter pops up + brightens, lands ~120ms after the prior one.
      const wave = gsap.timeline({ repeat: -1, repeatDelay: 4.2, delay: 1.4 });
      wave
        .to(letters, {
          y: -6,
          scale: 1.06,
          filter:
            "brightness(1.45) drop-shadow(0 0 10px rgba(255,255,255,0.55))",
          duration: 0.28,
          ease: "power2.out",
          stagger: { each: 0.07, from: "start" },
        })
        .to(
          letters,
          {
            y: 0,
            scale: 1,
            filter: "brightness(1)",
            duration: 0.55,
            ease: "power2.inOut",
            stagger: { each: 0.07, from: "start" },
          },
          "<+=0.14"
        );
    }, wordmarkRef);

    return () => ctx.revert();
  }, []);

  return (
    <div className={align === "center" ? "flex flex-col items-center text-center" : "flex flex-col"}>
      <h1
        ref={wordmarkRef}
        aria-label="GoalCall"
        className={`wordmark-fire font-headline ${wordmarkSize} font-black uppercase leading-[0.85] tracking-tighter`}
      >
        {"GOAL".split("").map((ch, i) => (
          <span
            key={`g-${i}`}
            data-wm-letter
            aria-hidden="true"
            className="wordmark-fire-letter"
          >
            {ch}
          </span>
        ))}
        <span className="brand-dot" aria-hidden="true" />
        {"CALL".split("").map((ch, i) => (
          <span
            key={`c-${i}`}
            data-wm-letter
            aria-hidden="true"
            className="wordmark-fire-letter"
          >
            {ch}
          </span>
        ))}
      </h1>
    </div>
  );
}

function FloatingField({
  name,
  label,
  type = "text",
  required,
  disabled,
  autoComplete,
  min,
  max,
  trailing,
  icon: Icon,
  defaultValue,
  value,
  onChange,
}: FieldProps) {
  const hasIcon = !!Icon;
  const inputPaddingLeft = hasIcon ? "pl-12" : "pl-4";
  const labelOffsetClass = hasIcon ? "left-12" : "left-4";
  const controlled = value !== undefined;

  return (
    <div className="auth-field group relative h-[60px] overflow-hidden rounded-[16px]">
      {Icon && (
        <span className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-on-surface-variant/80 transition-colors duration-200 group-focus-within:text-primary">
          <Icon size={18} />
        </span>
      )}
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        disabled={disabled}
        autoComplete={autoComplete}
        min={min}
        max={max}
        defaultValue={controlled ? undefined : defaultValue}
        value={controlled ? value : undefined}
        onChange={onChange ? (e) => onChange(e.target.value) : undefined}
        placeholder=" "
        className={`peer relative z-[1] h-full w-full bg-transparent ${inputPaddingLeft} pr-4 pt-5 pb-1 font-body text-base text-on-surface caret-primary transition-colors duration-200 placeholder:text-transparent focus:outline-none disabled:opacity-60`}
        style={trailing ? { paddingRight: "3rem" } : undefined}
      />
      <label
        htmlFor={name}
        className={`pointer-events-none absolute ${labelOffsetClass} top-1/2 z-[2] -translate-y-1/2 font-label text-sm text-on-surface-variant/85 transition-all duration-200 peer-focus:top-[10px] peer-focus:translate-y-0 peer-focus:text-[9px] peer-focus:font-bold peer-focus:uppercase peer-focus:tracking-[0.24em] peer-focus:text-primary peer-[:not(:placeholder-shown)]:top-[10px] peer-[:not(:placeholder-shown)]:translate-y-0 peer-[:not(:placeholder-shown)]:text-[9px] peer-[:not(:placeholder-shown)]:font-bold peer-[:not(:placeholder-shown)]:uppercase peer-[:not(:placeholder-shown)]:tracking-[0.24em] peer-[:not(:placeholder-shown)]:text-on-surface-variant`}
      >
        {label}
      </label>
      {trailing && <div className="absolute right-2.5 top-1/2 z-10 -translate-y-1/2">{trailing}</div>}
    </div>
  );
}

/**
 * Premium district picker — custom dropdown that replaces the native
 * <select>. Renders ~35 options grouped into Madrid municipio + Comunidad,
 * with live text search. Visual surface matches `.auth-field`.
 */
function DistrictPicker({
  value,
  onChange,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selected = useMemo(
    () => MADRID_DISTRICTS.find((d) => d.name === value),
    [value]
  );

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (name: string) =>
      q.length === 0 || name.toLowerCase().includes(q);
    const madrid = MADRID_DISTRICTS.filter(
      (d) => d.region === "madrid" && match(d.name)
    );
    const comunidad = MADRID_DISTRICTS.filter(
      (d) => d.region === "comunidad" && match(d.name)
    );
    return { madrid, comunidad };
  }, [query]);

  function closePicker() {
    setOpen(false);
    setQuery("");
  }

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        closePicker();
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        closePicker();
      }
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    // Autofocus the search field shortly after open animation
    const t = window.setTimeout(() => searchInputRef.current?.focus(), 80);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(t);
    };
  }, [open]);

  const totalFiltered = groups.madrid.length + groups.comunidad.length;

  function handleSelect(name: string) {
    onChange(name);
    closePicker();
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        data-open={open ? "true" : undefined}
        className="auth-field group flex h-[60px] w-full items-center gap-3 overflow-hidden rounded-[16px] px-4 text-left transition-all focus:outline-none disabled:cursor-not-allowed"
      >
        <span
          className={`shrink-0 transition-colors duration-200 ${
            open ? "text-primary" : "text-on-surface-variant/80"
          }`}
        >
          <MapPin size={18} />
        </span>
        <span className="flex min-w-0 flex-1 flex-col leading-tight">
          <span className="font-label text-[9px] font-bold uppercase tracking-[0.24em] text-on-surface-variant">
            Distrito
          </span>
          <span
            className={`truncate font-body text-sm ${
              selected ? "text-on-surface" : "text-on-surface-variant/70"
            }`}
          >
            {selected ? selected.name : "Selecciona uno"}
          </span>
        </span>
        <span
          className={`shrink-0 text-on-surface-variant transition-transform duration-200 ${
            open ? "rotate-180 text-primary" : ""
          }`}
        >
          <ChevronDown size={16} />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Distrito"
          className="district-pop relative mt-2 w-full overflow-hidden rounded-[18px]"
        >
          {/* Search */}
          <div className="relative border-b border-white/[0.08] px-3 py-2.5">
            <span className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-on-surface-variant/70">
              <Search size={14} />
            </span>
            <input
              ref={searchInputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar distrito..."
              className="h-9 w-full rounded-[10px] bg-white/[0.04] pl-8 pr-3 font-body text-sm text-on-surface placeholder:text-on-surface-variant/60 focus:bg-white/[0.07] focus:outline-none"
            />
          </div>

          {/* List */}
          <div className="max-h-[280px] overflow-y-auto py-1.5">
            {totalFiltered === 0 && (
              <div className="px-4 py-6 text-center font-body text-sm text-on-surface-variant/70">
                Sin resultados
              </div>
            )}

            {groups.madrid.length > 0 && (
              <DistrictGroup
                title="Madrid · Distritos"
                count={groups.madrid.length}
                items={groups.madrid}
                selectedValue={value}
                onSelect={handleSelect}
              />
            )}

            {groups.comunidad.length > 0 && (
              <DistrictGroup
                title="Comunidad · Municipios"
                count={groups.comunidad.length}
                items={groups.comunidad}
                selectedValue={value}
                onSelect={handleSelect}
              />
            )}
          </div>
        </div>
      )}

      <input type="hidden" name="district" value={value} />
    </div>
  );
}

function DistrictGroup({
  title,
  count,
  items,
  selectedValue,
  onSelect,
}: {
  title: string;
  count: number;
  items: ReadonlyArray<{ name: string }>;
  selectedValue: string;
  onSelect: (name: string) => void;
}) {
  return (
    <div className="px-1.5 pb-1">
      <div className="flex items-center justify-between px-3 pt-2 pb-1">
        <span className="font-label text-[9px] font-bold uppercase tracking-[0.28em] text-primary/85">
          {title}
        </span>
        <span className="font-label text-[9px] uppercase tracking-[0.2em] text-on-surface-variant/60">
          {count}
        </span>
      </div>
      <ul className="flex flex-col">
        {items.map((d) => {
          const active = d.name === selectedValue;
          return (
            <li key={d.name}>
              <button
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => onSelect(d.name)}
                className={`group flex w-full items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-left font-body text-sm transition-colors ${
                  active
                    ? "bg-primary/10 text-primary"
                    : "text-on-surface hover:bg-white/[0.05]"
                }`}
              >
                <span className="truncate">{d.name}</span>
                {active && (
                  <span className="shrink-0 text-primary">
                    <Check size={14} strokeWidth={2.5} />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function AuthPanel() {
  const { showToast } = useToast();
  const [next] = useState(() => {
    if (typeof window === "undefined") return "/map";
    return new URLSearchParams(window.location.search).get("next") || "/map";
  });

  const [mode, setMode] = useState<Mode>("login");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPw, setShowPw] = useState(false);
  const [district, setDistrict] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [alreadyRegisteredEmail, setAlreadyRegisteredEmail] = useState<string | null>(null);
  const [resendingExisting, setResendingExisting] = useState(false);

  // Surface auth failures bubbled back from the /auth/callback route handler
  // (e.g. an expired link or a failed code exchange), then clean the URL.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const authError = params.get("authError");
    if (!authError) return;
    setError(authError);
    showToast(authError, "error", 4500);
    const url = new URL(window.location.href);
    url.searchParams.delete("authError");
    window.history.replaceState({}, "", url.toString());
  }, [showToast]);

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
    setAlreadyRegisteredEmail(null);
    setBusy(true);
    try {
      const emailValue = String(formData.get("email") || "").trim();
      const password = String(formData.get("password") || "");
      const name = String(formData.get("name") || "").trim();
      const age = Number(formData.get("age"));
      const district = String(formData.get("district") || "").trim();

      if (!emailValue || !password) throw new Error("Email y contraseña son obligatorios");

      if (mode === "login") {
        showToast("Iniciando sesion...", "info");
        try {
          await signInWithEmail(emailValue, password);
        } catch (e) {
          const raw = e instanceof Error ? e.message : String(e);
          if (/email\s*not\s*confirmed/i.test(raw)) {
            if (typeof window !== "undefined") {
              window.sessionStorage.setItem("pending-confirmation-email", emailValue);
            }
            showToast("Confirma tu email para entrar.", "info", 3500);
            window.location.assign(
              `/auth/confirm-email?email=${encodeURIComponent(emailValue)}`
            );
            return;
          }
          throw e;
        }
        showToast("Bienvenido a GoalCall", "success", 2000);
        window.location.assign(next);
      } else {
        if (!name) throw new Error("Nombre obligatorio");
        if (!Number.isFinite(age) || age < 10 || age > 80) throw new Error("Edad invalida");
        showToast("Creando tu cuenta...", "info");
        const result = await signUpWithEmail({ email: emailValue, password, name, age, district });
        if (result.alreadyRegistered) {
          setAlreadyRegisteredEmail(emailValue);
          setBusy(false);
          return;
        }
        if (result.needsConfirmation) {
          if (typeof window !== "undefined") {
            window.sessionStorage.setItem("pending-confirmation-email", emailValue);
          }
          showToast("Te enviamos un email de confirmacion.", "success", 3000);
          window.location.assign(
            `/auth/confirm-email?email=${encodeURIComponent(emailValue)}`
          );
          return;
        }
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

  function switchMode(m: Mode) {
    if (m === mode || busy) return;
    setError(null);
    setAlreadyRegisteredEmail(null);
    setMode(m);
  }

  function goToLoginWithEmail(prefill: string) {
    setError(null);
    setAlreadyRegisteredEmail(null);
    setEmail(prefill);
    setMode("login");
  }

  async function onResendForExisting() {
    if (!alreadyRegisteredEmail || resendingExisting) return;
    setResendingExisting(true);
    try {
      await resendConfirmationEmail(alreadyRegisteredEmail);
      showToast("Email de confirmación reenviado.", "success", 3000);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "No pudimos reenviar el email";
      showToast(msg, "error", 4000);
    } finally {
      setResendingExisting(false);
    }
  }

  return (
    <main className="relative isolate min-h-dvh w-full overflow-hidden bg-surface px-5 py-8 text-on-surface sm:px-8 sm:py-12">
      {/* Ambient backdrop — large blurred orbs add depth without competing with content */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="auth-orb auth-orb-primary -top-40 -left-32 h-[460px] w-[460px]" />
        <div className="auth-orb auth-orb-secondary -bottom-48 -right-24 h-[420px] w-[420px]" />
        <div className="auth-orb auth-orb-primary left-1/2 top-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 opacity-30" />
      </div>

      <div className="relative mx-auto grid min-h-[calc(100dvh-4rem)] w-full max-w-6xl items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        {/* HERO — desktop only */}
        <section className="hidden lg:block">
          <div className="auth-panel-enter max-w-xl">
            <div className="mb-9 flex items-center gap-5">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-[26px] border border-primary/25 bg-primary/[0.08]">
                <div className="absolute inset-0 rounded-[26px] shadow-[0_0_60px_-12px_rgba(142,255,113,0.7)]" />
                <img src="/Logo.svg" alt="GoalCall Logo" className="relative h-14 w-14 object-contain" />
              </div>
              <WordmarkLockup size="lg" />
            </div>

            <p className="mb-9 font-label text-[11px] uppercase tracking-[0.42em] text-on-surface-variant">
              · Where can I play right now? ·
            </p>

            <h2 className="max-w-lg font-headline text-[64px] font-black uppercase leading-[0.92] tracking-tighter">
              Mira que pista
              <br />
              se esta llenando
              <br />
              <span className="text-primary">y sal a jugar.</span>
            </h2>
            <p className="mt-6 max-w-md font-body text-base leading-relaxed text-on-surface-variant">
              Abre el mapa y encuentra en segundos donde se esta moviendo la gente.
              Sin chats, sin organizar. Solo aparece.
            </p>

            <div className="mt-10 space-y-4">
              {[
                { icon: MapPin, title: "Mapa en vivo", text: "Detecta movimiento real en Madrid." },
                { icon: Users, title: "Senal social", text: "Cuantos van, que ambiente te espera." },
                { icon: TimerReset, title: "Decision rapida", text: "De la calle a la pista en un minuto." },
              ].map((item) => (
                <div key={item.title} className="flex items-center gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-primary/15 bg-primary/[0.06] text-primary">
                    <item.icon size={18} />
                  </div>
                  <div>
                    <div className="font-headline text-base font-black uppercase tracking-tight">{item.title}</div>
                    <div className="font-body text-sm text-on-surface-variant">{item.text}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FORM PANEL */}
        <div className="auth-panel-enter w-full max-w-md justify-self-center lg:max-w-[440px]">
          {/* Mobile hero */}
          <div className="mb-8 flex flex-col items-center lg:hidden">
            <div className="relative mb-5 inline-flex h-20 w-20 items-center justify-center">
              <div className="absolute inset-0 rounded-[24px] bg-primary/[0.08] shadow-[0_0_60px_-12px_rgba(142,255,113,0.6)]" />
              <img src="/Logo.svg" alt="GoalCall Logo" className="relative h-16 w-16 object-contain" />
            </div>
            <WordmarkLockup size="md" align="center" />
            <p className="mt-3 font-label text-[10px] uppercase tracking-[0.36em] text-on-surface-variant">
              · Where can I play right now? ·
            </p>
          </div>

          <div className="auth-card rounded-[28px] px-5 py-6 sm:px-7 sm:py-8">
            {/* Sliding segmented mode switcher */}
            <div className="relative mb-7 grid grid-cols-2 rounded-[16px] bg-surface-container-low/80 p-1">
              <div
                aria-hidden="true"
                className="absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-[12px] bg-primary shadow-[0_4px_14px_-4px_rgba(142,255,113,0.55)] transition-transform duration-300 ease-out"
                style={{ transform: mode === "register" ? "translateX(100%)" : "translateX(0)" }}
              />
              <button
                type="button"
                onClick={() => switchMode("login")}
                disabled={busy}
                className={`relative z-10 rounded-[12px] py-3 font-label text-[11px] font-bold uppercase tracking-[0.2em] transition-colors ${
                  mode === "login" ? "text-on-primary" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => switchMode("register")}
                disabled={busy}
                className={`relative z-10 rounded-[12px] py-3 font-label text-[11px] font-bold uppercase tracking-[0.2em] transition-colors ${
                  mode === "register" ? "text-on-primary" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Crear cuenta
              </button>
            </div>

            <div className="mb-7">
              <h2 className="font-headline text-[42px] font-black uppercase leading-[0.88] tracking-tighter sm:text-[48px]">
                {mode === "login" ? (
                  <>
                    Vuelve
                    <br />
                    al partido
                  </>
                ) : (
                  <>
                    Unete a
                    <br />
                    las pistas
                  </>
                )}
              </h2>
              <p className="mt-3 font-body text-sm text-on-surface-variant">
                {mode === "login"
                  ? "Las pistas se calientan. Sal antes que arranque."
                  : "Mira donde se juega ahora. Coge las botas y sal."}
              </p>
            </div>

            {/* Google CTA — primary, fastest path */}
            <button
              type="button"
              disabled={busy}
              onClick={onGoogle}
              className="auth-google-btn group mb-5 flex w-full items-center justify-center gap-3 rounded-[18px] bg-white px-6 py-4 font-headline text-sm font-bold uppercase tracking-tight text-[#0e0e0e] shadow-[0_10px_30px_-14px_rgba(255,255,255,0.5)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_40px_-12px_rgba(255,255,255,0.65)] active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {busy ? <Loader2 size={20} className="animate-spin" /> : <GoogleGlyph size={20} />}
              <span>{busy ? "Conectando..." : "Continuar con Google"}</span>
            </button>

            <div className="relative mb-5 flex items-center">
              <div className="h-px flex-grow bg-outline-variant/20" />
              <span className="px-3 font-label text-[10px] uppercase tracking-[0.3em] text-outline">
                o con email
              </span>
              <div className="h-px flex-grow bg-outline-variant/20" />
            </div>

            <form action={onSubmit} className="space-y-4" key={mode}>
              {mode === "register" && (
                <>
                  <div className="auth-field-enter" style={{ animationDelay: "0ms" }}>
                    <FloatingField
                      name="name"
                      label="Nombre"
                      required
                      disabled={busy}
                      autoComplete="given-name"
                      icon={UserIcon}
                    />
                  </div>
                  <div className="auth-field-enter" style={{ animationDelay: "60ms" }}>
                    <FloatingField
                      name="age"
                      label="Edad"
                      type="number"
                      required
                      disabled={busy}
                      min={USER_AGE_MIN}
                      max={USER_AGE_MAX}
                    />
                  </div>
                  <div className="auth-field-enter" style={{ animationDelay: "90ms" }}>
                    <DistrictPicker value={district} onChange={setDistrict} disabled={busy} />
                  </div>
                </>
              )}

              <div
                className="auth-field-enter"
                style={{ animationDelay: mode === "register" ? "120ms" : "0ms" }}
              >
                <FloatingField
                  name="email"
                  label="Email"
                  type="email"
                  required
                  disabled={busy}
                  autoComplete="email"
                  icon={Mail}
                  value={email}
                  onChange={setEmail}
                />
              </div>

              <div
                className="auth-field-enter"
                style={{ animationDelay: mode === "register" ? "180ms" : "60ms" }}
              >
                <FloatingField
                  name="password"
                  label="Contraseña"
                  type={showPw ? "text" : "password"}
                  required
                  disabled={busy}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  icon={Lock}
                  trailing={
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      disabled={busy}
                      aria-label={showPw ? "Ocultar contraseña" : "Mostrar contraseña"}
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-on-surface-variant transition-colors hover:bg-white/5 hover:text-on-surface"
                    >
                      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  }
                />
              </div>

              {mode === "login" && (
                <div className="-mt-1 flex justify-end">
                  <Link
                    href={`/auth/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ""}`}
                    className="font-label text-[11px] font-bold uppercase tracking-[0.18em] text-on-surface-variant transition-colors hover:text-primary"
                  >
                    ¿Olvidaste tu contraseña?
                  </Link>
                </div>
              )}

              {mode === "register" && (
                <label
                  className="auth-field-enter flex items-start gap-3 font-body text-xs text-outline-variant"
                  style={{ animationDelay: "240ms" }}
                >
                  <input type="checkbox" required disabled={busy} className="mt-0.5 h-4 w-4 accent-primary" />
                  <span>
                    Acepto los <span className="font-bold text-primary">terminos</span> y la{" "}
                    <span className="font-bold text-primary">politica de privacidad</span>
                  </span>
                </label>
              )}

              {alreadyRegisteredEmail && (
                <div className="auth-error-in space-y-3 rounded-[16px] border border-primary/25 bg-primary/[0.06] p-3.5">
                  <div className="flex items-start gap-3">
                    <AlertCircle size={18} className="mt-0.5 shrink-0 text-primary" />
                    <div>
                      <div className="font-label text-[10px] font-bold uppercase tracking-[0.2em] text-primary">
                        Email ya registrado
                      </div>
                      <div className="mt-0.5 font-body text-sm text-on-surface">
                        Ya hay una cuenta con <span className="font-semibold">{alreadyRegisteredEmail}</span>. Inicia sesión o recupera tu contraseña.
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => goToLoginWithEmail(alreadyRegisteredEmail)}
                      className="flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-primary px-4 py-2.5 font-headline text-[12px] font-black uppercase tracking-tight text-on-primary transition-transform active:scale-[0.98]"
                    >
                      <LogIn size={14} />
                      <span>Iniciar sesión</span>
                    </button>
                    <Link
                      href={`/auth/forgot-password?email=${encodeURIComponent(alreadyRegisteredEmail)}`}
                      className="flex flex-1 items-center justify-center gap-2 rounded-[14px] border border-outline-variant/25 bg-surface-container-high px-4 py-2.5 font-headline text-[12px] font-black uppercase tracking-tight text-on-surface transition-transform active:scale-[0.98]"
                    >
                      <KeyRound size={14} />
                      <span>Restablecer</span>
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={onResendForExisting}
                    disabled={resendingExisting}
                    className="flex w-full items-center justify-center gap-2 font-label text-[11px] font-bold uppercase tracking-[0.18em] text-on-surface-variant transition-colors hover:text-primary disabled:opacity-60"
                  >
                    {resendingExisting ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <RotateCw size={12} />
                    )}
                    <span>¿No has confirmado tu email? Reenviar</span>
                  </button>
                </div>
              )}

              {error && !alreadyRegisteredEmail && (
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
                    <span>Procesando...</span>
                  </>
                ) : (
                  <>
                    <span>{mode === "login" ? "Entrar al circuito" : "Crear cuenta"}</span>
                    <ArrowRight size={18} />
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Footer trust strip */}
          <div className="mt-6 flex items-center justify-between px-1 font-label text-[9px] uppercase tracking-[0.3em] text-outline/70">
            <span>v0.1.0</span>
            <span className="font-label tracking-[0.3em]">
              Creada por <span className="font-bold text-on-surface-variant">Joshua Carbajal</span>
            </span>
            <span>© 2026</span>
          </div>
        </div>
      </div>
    </main>
  );
}
