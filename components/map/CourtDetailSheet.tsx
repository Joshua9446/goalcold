"use client";

import type { Court } from "@/types/court";
import type { CourtStats } from "@/types/stats";
import type { ArrivalChoice } from "@/services/plans";
import { createPlan } from "@/services/plans";
import { activityColor, activityLabel, activityLevel } from "@/utils/activity";
import { recordCheckIn } from "@/services/gamification";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/hooks/useToast";
import { Users, Loader, ArrowRight, MapPin, X, Cake, Navigation } from "lucide-react";
import { useMemo, useState } from "react";

const choices: { id: ArrivalChoice; label: string; window: string }[] = [
  { id: "now", label: "Ahora", window: "0–15 min" },
  { id: "soon", label: "Pronto", window: "15–60 min" },
  { id: "later", label: "Luego", window: "1–2 h" },
];

function formatDistance(distance?: number) {
  if (distance === undefined) return null;
  if (distance < 1) return { value: Math.round(distance * 1000), unit: "m" };
  return { value: Number(distance.toFixed(1)), unit: "km" };
}

export function CourtDetailSheet({
  court,
  stats,
  distance,
  onClose,
  onJoined,
}: {
  court: Court;
  stats: CourtStats | undefined;
  distance?: number;
  onClose: () => void;
  onJoined: () => void;
}) {
  const { user } = useSession();
  const { showToast } = useToast();
  const [choice, setChoice] = useState<ArrivalChoice>("now");
  const [busy, setBusy] = useState(false);

  const players = stats?.players_going ?? 0;
  const level = activityLevel(players);
  const levelLabel = useMemo(() => activityLabel(level), [level]);
  const color = activityColor(level);
  const formattedDistance = formatDistance(distance);

  async function join() {
    setBusy(true);
    try {
      if (user?.id) {
        recordCheckIn(user.id).catch((gamificationError) => {
          console.warn("gamification check-in failed", gamificationError);
        });
      }
      await createPlan({ courtId: court.id, choice });
      showToast(`¡Te uniste a ${court.name}!`, "success", 3000);
      onJoined();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Error al unirse";
      showToast(message, "error", 4000);
      setBusy(false);
    }
  }

  return (
    <>
      {/* Backdrop — gentle dim so the map breathes through. z-[55] so it sits
          above the BottomNav (z-50) but below the sheet (z-[60]). */}
      <button
        onClick={onClose}
        aria-label="Cerrar"
        className="fixed inset-0 z-[55] bg-black/30 backdrop-blur-[2px]"
      />

      {/* Sheet — fixed so it sits above the BottomNav (z-50) on mobile */}
      <div className="fixed bottom-0 left-0 right-0 z-[60] px-2 pb-2 sm:px-3 sm:pb-3 sheet-enter [padding-bottom:max(env(safe-area-inset-bottom),0.5rem)]">
        <div className="glass-panel-strong mx-auto w-full max-w-2xl rounded-[28px] overflow-hidden">
          {/* Drag handle */}
          <div className="pt-3 pb-1 flex justify-center">
            <div className="w-10 h-1.5 rounded-full bg-white/15" />
          </div>

          <div className="px-5 pb-6 pt-2 flex flex-col gap-5">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10.5px] font-semibold"
                    style={{
                      background: `${color}22`,
                      color,
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ background: color }}
                    />
                    {levelLabel}
                  </span>
                  {stats?.hot && (
                    <span className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10.5px] font-semibold bg-[#ff3b30]/15 text-[#ff7a6a]">
                      🔥 Hot
                    </span>
                  )}
                </div>
                <h2
                  className="text-[22px] font-semibold tracking-tight text-white leading-[1.18] line-clamp-2 [text-wrap:balance]"
                  title={court.name}
                >
                  {court.name}
                </h2>
                <div className="mt-1 flex items-center gap-1.5 text-[12.5px] text-[#9aa3ad]">
                  <MapPin size={13} strokeWidth={2.2} />
                  <span>{court.district ?? "Madrid"}</span>
                </div>
              </div>

              <button
                onClick={onClose}
                aria-label="Cerrar"
                className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center bg-white/5 hover:bg-white/10 text-white/80 transition-colors active:scale-95"
              >
                <X size={18} strokeWidth={2.2} />
              </button>
            </div>

            {/* Metrics row */}
            <div className="grid grid-cols-3 gap-2.5">
              <Metric
                icon={<Users size={14} strokeWidth={2.4} />}
                label="Jugadores"
                value={players.toString()}
                accent
              />
              <Metric
                icon={<Cake size={14} strokeWidth={2.4} />}
                label="Edad media"
                value={stats?.avg_age != null ? `${stats.avg_age}` : "—"}
                suffix={stats?.avg_age != null ? "años" : undefined}
              />
              {formattedDistance ? (
                <Metric
                  icon={<Navigation size={14} strokeWidth={2.4} />}
                  label="Distancia"
                  value={`${formattedDistance.value}`}
                  suffix={formattedDistance.unit}
                />
              ) : (
                <Metric
                  icon={<Navigation size={14} strokeWidth={2.4} />}
                  label="Distancia"
                  value="—"
                />
              )}
            </div>

            {/* Arrival selector — three real-time intent tiers (max 2h) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="text-[11px] font-medium text-[#9aa3ad]">
                  ¿Cuándo llegas?
                </div>
                <div className="text-[10px] text-white/40">
                  Máx. 2 h
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {choices.map((c) => {
                  const active = c.id === choice;
                  return (
                    <button
                      key={c.id}
                      onClick={() => setChoice(c.id)}
                      className={`py-2.5 px-1 rounded-xl text-[12px] font-semibold transition-all active:scale-95 flex flex-col items-center gap-0.5 ${
                        active
                          ? "bg-[#22c55e] text-[#03110a] shadow-[0_6px_20px_-6px_rgba(34,197,94,0.55)]"
                          : "bg-white/5 text-white/80 hover:bg-white/10"
                      }`}
                    >
                      <span>{c.label}</span>
                      <span
                        className={`text-[9.5px] font-medium ${
                          active ? "text-[#03110a]/70" : "text-white/45"
                        }`}
                      >
                        {c.window}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary CTA — neon stadium glow, pulses gently to draw the eye */}
            <button
              disabled={busy}
              onClick={join}
              className="cta-primary w-full rounded-2xl py-[18px] font-extrabold text-[16px] uppercase tracking-[0.08em] flex items-center justify-center gap-2.5 transition-[transform,filter] duration-150 disabled:opacity-70"
            >
              <span className="relative z-10 flex items-center justify-center gap-2.5">
                {busy ? (
                  <>
                    <Loader size={20} className="animate-spin" />
                    Uniendo…
                  </>
                ) : (
                  <>
                    Voy a jugar
                    <ArrowRight size={20} strokeWidth={2.6} />
                  </>
                )}
              </span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

function Metric({
  icon,
  label,
  value,
  suffix,
  accent,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  suffix?: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-2xl bg-white/[0.04] border border-white/[0.06] px-3 py-3 flex flex-col gap-1.5">
      <div className="flex items-center gap-1.5 text-[10.5px] font-medium uppercase tracking-wide text-[#9aa3ad]">
        <span className={accent ? "text-[#22c55e]" : "text-[#9aa3ad]"}>{icon}</span>
        {label}
      </div>
      <div className="flex items-baseline gap-1">
        <span
          className={`text-[22px] font-semibold leading-none ${
            accent ? "text-[#22c55e]" : "text-white"
          }`}
        >
          {value}
        </span>
        {suffix && (
          <span className="text-[11.5px] text-[#9aa3ad]">{suffix}</span>
        )}
      </div>
    </div>
  );
}
