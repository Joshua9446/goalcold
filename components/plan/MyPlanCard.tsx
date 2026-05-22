"use client";

import { cancelPlan } from "@/services/plans";
import { useMyPlan } from "@/hooks/useMyPlan";
import { useToast } from "@/hooks/useToast";
import {
  INTENT_LATER_START_DELAY_MIN,
  INTENT_NOW_START_DELAY_MIN,
  INTENT_SOON_START_DELAY_MIN,
  PLAN_VALIDITY_MIN,
} from "@/utils/constants";
import type { IntentTier } from "@/types/plan";
import { Loader, MapPin, X } from "lucide-react";
import { useEffect, useState } from "react";

function startDelayMinFor(tier: IntentTier): number {
  switch (tier) {
    case "now":
      return INTENT_NOW_START_DELAY_MIN;
    case "soon":
      return INTENT_SOON_START_DELAY_MIN;
    case "later":
      return INTENT_LATER_START_DELAY_MIN;
  }
}

function formatMinutes(min: number): string {
  if (min < 1) return "menos de un minuto";
  if (min === 1) return "1 minuto";
  if (min < 60) return `${min} minutos`;
  const hours = Math.floor(min / 60);
  const rest = min % 60;
  if (rest === 0) return hours === 1 ? "1 hora" : `${hours} horas`;
  return `${hours}h ${rest}min`;
}

/**
 * "Mi plan" card with explicit "No voy" cancel. Designed to drop into
 * both Profile and Activity screens without leaking screen-specific chrome.
 */
export function MyPlanCard() {
  const { plan, loading, refresh } = useMyPlan();
  const { showToast } = useToast();
  const [cancelling, setCancelling] = useState(false);
  const [tick, setTick] = useState(0);

  // 30-second ticker so the live countdown ("Empieza en X min") refreshes.
  useEffect(() => {
    if (!plan || plan.lifecycle !== "incoming") return;
    const id = setInterval(() => setTick((t) => t + 1), 30 * 1000);
    return () => clearInterval(id);
  }, [plan]);

  if (loading) {
    return (
      <div className="bg-surface-container-low border-2 border-outline-variant/20 p-6 flex items-center gap-3 text-on-surface-variant">
        <Loader size={16} className="animate-spin" />
        <span className="font-label text-xs uppercase tracking-widest">
          Cargando tu plan…
        </span>
      </div>
    );
  }

  if (!plan || plan.lifecycle === "expired") {
    return (
      <div className="bg-surface-container-low border-2 border-outline-variant/20 p-6">
        <div className="font-label text-[10px] text-outline uppercase tracking-widest mb-1">
          Sin plan activo
        </div>
        <p className="font-body text-sm text-on-surface-variant">
          Pulsa <span className="text-primary font-semibold">Voy a jugar</span> en
          cualquier cancha del mapa para que tu contador aparezca en vivo.
        </p>
      </div>
    );
  }

  // Force re-eval of derived countdown via `tick` dependency without keeping
  // it as state (computeLifecycle reruns inside the hook on its own clock).
  void tick;
  const isActive = plan.lifecycle === "active";
  const createdAtMs = new Date(plan.created_at).getTime();
  const startDelayMs = startDelayMinFor(plan.tier) * 60 * 1000;
  const validityMs = PLAN_VALIDITY_MIN * 60 * 1000;
  const now = Date.now();
  const minutesUntilStart = Math.max(
    0,
    Math.ceil((createdAtMs + startDelayMs - now) / 60000)
  );
  const minutesUntilExpire = Math.max(
    0,
    Math.ceil((createdAtMs + startDelayMs + validityMs - now) / 60000)
  );

  async function handleCancel() {
    if (cancelling) return;
    setCancelling(true);
    try {
      await cancelPlan();
      showToast("Plan cancelado", "success", 2500);
      await refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "No se pudo cancelar";
      showToast(msg, "error", 3500);
    } finally {
      setCancelling(false);
    }
  }

  const statusLabel = isActive ? "Cuenta en la cancha" : "En espera";
  const statusColor = isActive ? "#22c55e" : "#ffb020";

  return (
    <div className="bg-surface-container-low border-2 border-outline-variant/20 p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span
          className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[10.5px] font-bold uppercase tracking-widest"
          style={{ background: `${statusColor}22`, color: statusColor }}
        >
          <span
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: statusColor }}
          />
          {statusLabel}
        </span>
        <span className="font-label text-[10px] text-outline uppercase tracking-widest">
          {isActive
            ? `Caduca en ${formatMinutes(minutesUntilExpire)}`
            : `Empieza en ${formatMinutes(minutesUntilStart)}`}
        </span>
      </div>

      <div className="flex flex-col gap-1">
        <h4 className="font-headline text-2xl font-black uppercase leading-snug line-clamp-2 [text-wrap:balance]">
          {plan.court.name}
        </h4>
        <div className="flex items-center gap-1.5 text-[12px] text-on-surface-variant">
          <MapPin size={13} strokeWidth={2.2} />
          <span>{plan.court.district ?? "Madrid"}</span>
        </div>
      </div>

      <button
        onClick={handleCancel}
        disabled={cancelling}
        className="self-start inline-flex items-center gap-2 bg-error/15 hover:bg-error/25 text-error border border-error/30 px-5 py-2.5 font-headline text-xs font-black uppercase tracking-widest transition-colors active:scale-95 disabled:opacity-60"
      >
        {cancelling ? (
          <Loader size={14} className="animate-spin" />
        ) : (
          <X size={14} strokeWidth={2.4} />
        )}
        No voy
      </button>
    </div>
  );
}
