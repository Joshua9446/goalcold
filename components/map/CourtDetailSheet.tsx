"use client";

import type { Court } from "@/types/court";
import type { CourtStats } from "@/types/stats";
import type { ArrivalChoice } from "@/services/plans";
import { createPlan } from "@/services/plans";
import { activityColor, activityLabel, activityLevel } from "@/utils/activity";
import { recordCheckIn } from "@/services/gamification";
import { useSession } from "@/hooks/useSession";
import { useToast } from "@/hooks/useToast";
import { Users, Loader, ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";

const choices: { id: ArrivalChoice; label: string }[] = [
  { id: "now", label: "AHORA" },
  { id: "in_30", label: "EN 30 MIN" },
  { id: "in_60", label: "EN 1 H" },
  { id: "later", label: "LUEGO" },
];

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
  const [err, setErr] = useState<string | null>(null);

  const players = stats?.players_going ?? 0;
  const level = activityLevel(players);
  const levelLabel = useMemo(() => activityLabel(level), [level]);
  const color = activityColor(level);

  async function join() {
    setBusy(true);
    setErr(null);
    try {
      if (user?.id) {
        recordCheckIn(user.id).catch((gamificationError) => {
          console.warn("gamification check-in failed", gamificationError);
        });
      }
      await createPlan({ courtId: court.id, choice });
      showToast(`¡Te uniste a ${court.name}! 🎉`, "success", 3000);
      onJoined();
    } catch (e) {
      const message = e instanceof Error ? e.message : "Error al unirse";
      setErr(message);
      showToast(message, "error", 4000);
      setBusy(false);
    }
  }

  return (
    <div className="absolute bottom-0 left-0 w-full z-40">
      <div className="bg-surface-container-low/95 backdrop-blur-2xl border-t border-primary/20 pt-2 pb-20 px-6 max-w-2xl mx-auto shadow-[0_-20px_60px_-15px_rgba(0,0,0,0.8)]">
        {/* Handle */}
        <div className="w-12 h-1 bg-primary/30 mx-auto mb-6 rounded-full"></div>

        <div className="flex flex-col gap-5">
          {/* Header Section - Court Name & Status */}
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <h1 className="font-headline text-3xl font-black tracking-tighter text-primary uppercase leading-none mb-1">
                  {court.name}
                </h1>
                <p className="font-label text-xs text-on-surface-variant uppercase tracking-wider">
                  {court.district ?? "Madrid"}
                </p>
              </div>
            </div>

            {/* Live Status Banner */}
            <div
              className="border-l-4 pl-3 py-2 flex items-center justify-between"
              style={{ borderLeftColor: color }}
            >
              <div>
                <div className="font-label text-[9px] uppercase tracking-widest text-on-surface-variant mb-0.5">
                  Estado
                </div>
                <div className="font-headline text-sm font-bold text-on-surface">
                  {levelLabel}
                </div>
              </div>
              <div className="text-3xl">{players >= 8 ? "🔥" : players >= 4 ? "⚽" : "◉"}</div>
            </div>
          </div>

          {/* Key Info Grid */}
          <div className="grid grid-cols-3 gap-2">
            {/* Players */}
            <div className="bg-surface-container/50 border border-outline-variant/10 p-3 rounded-none">
              <div className="font-label text-[8px] uppercase tracking-widest text-on-surface-variant mb-1">
                Jugadores
              </div>
              <div className="flex items-end gap-1">
                <span className="font-headline text-2xl font-black leading-none">
                  {players}
                </span>
                <Users size={20} className="text-primary mb-0.5" />
              </div>
            </div>

            {/* Age */}
            <div className="bg-surface-container/50 border border-outline-variant/10 p-3 rounded-none">
              <div className="font-label text-[8px] uppercase tracking-widest text-on-surface-variant mb-1">
                Edad Media
              </div>
              <div className="flex items-end gap-1">
                <span className="font-headline text-2xl font-black leading-none">
                  {stats?.avg_age ?? "—"}
                </span>
                <span className="text-xs">años</span>
              </div>
            </div>

            {/* Distance */}
            {distance !== undefined && (
              <div className="bg-surface-container/50 border border-outline-variant/10 p-3 rounded-none">
                <div className="font-label text-[8px] uppercase tracking-widest text-on-surface-variant mb-1">
                  Distancia
                </div>
                <div className="flex items-end gap-1">
                  <span className="font-headline text-2xl font-black leading-none">
                    {distance < 1 ? Math.round(distance * 1000) : distance.toFixed(1)}
                  </span>
                  <span className="text-xs">{distance < 1 ? "m" : "km"}</span>
                </div>
              </div>
            )}
          </div>

          {/* Arrival Time Selector */}
          <div>
            <h3 className="font-label text-[9px] text-on-surface-variant uppercase tracking-widest mb-2 block">
              Cuando llegas
            </h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {choices.map((c) => {
                const active = c.id === choice;
                return (
                  <button
                    key={c.id}
                    onClick={() => setChoice(c.id)}
                    className={`py-3 px-2 font-label text-xs font-bold uppercase tracking-wider transition-all ${
                      active
                        ? "bg-primary text-on-primary border-2 border-primary"
                        : "bg-surface-container border-2 border-outline-variant/20 text-on-surface hover:border-primary/50"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Error Message */}
          {err && (
            <div className="bg-error/5 border-l-2 border-error pl-3 py-2">
              <div className="font-label text-[9px] uppercase tracking-widest text-error mb-0.5">
                Error
              </div>
              <div className="font-body text-xs text-on-surface">{err}</div>
            </div>
          )}

          {/* Primary Action - Join Button */}
          <button
            disabled={busy}
            onClick={join}
            className="bg-primary text-on-primary py-4 px-6 font-headline font-black text-lg tracking-wider uppercase hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 border-2 border-primary shadow-[0_0_40px_-5px_rgba(142,255,113,0.4)]"
          >
            {busy ? (
              <>
                <Loader size={20} className="animate-spin" />
                <span>UNIENDO...</span>
              </>
            ) : (
              <>
                <ArrowRight size={20} />
                <span>UNIRME</span>
              </>
            )}
          </button>

          {/* Close Button */}
          <button
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface py-2 font-label text-xs uppercase tracking-wider transition-colors"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
