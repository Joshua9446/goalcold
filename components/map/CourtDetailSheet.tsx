"use client";

import type { Court, CourtStats } from "@/services/db/types";
import type { ArrivalChoice } from "@/services/plans";
import { upsertMyPlan } from "@/services/plans";
import { activityLabel, activityLevel } from "@/utils/activity";
import { useMemo, useState } from "react";

const choices: { id: ArrivalChoice; label: string }[] = [
  { id: "now", label: "AHORA" },
  { id: "in_30", label: "30 MIN" },
  { id: "in_60", label: "1 H" },
  { id: "later", label: "LUEGO" },
];

export function CourtDetailSheet({
  court,
  stats,
  onClose,
  onJoined,
}: {
  court: Court;
  stats: CourtStats | undefined;
  onClose: () => void;
  onJoined: () => void;
}) {
  const [choice, setChoice] = useState<ArrivalChoice>("now");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const players = stats?.players_going ?? 0;
  const level = activityLevel(players);
  const levelLabel = useMemo(() => activityLabel(level), [level]);

  async function join() {
    setBusy(true);
    setErr(null);
    try {
      await upsertMyPlan({ courtId: court.id, choice });
      onJoined();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Error");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-x-0 bottom-0 z-[1000]">
      <div className="bg-surface-container-low/70 backdrop-blur-xl border-t border-outline-variant/20 pt-2 pb-24 px-5 max-w-2xl mx-auto shadow-[0_-20px_60px_-15px_rgba(0,0,0,0.5)]">
        <div className="w-12 h-1 bg-surface-container-highest mx-auto mb-5" />

        <div className="flex justify-between items-start gap-4">
          <div className="min-w-0">
            {stats?.hot ? (
              <div className="bg-secondary text-on-secondary px-3 py-0.5 inline-block mb-2 font-label text-[10px] font-bold tracking-widest uppercase">
                HOT COURT
              </div>
            ) : (
              <div className="bg-surface-container-high text-on-surface-variant px-3 py-0.5 inline-block mb-2 font-label text-[10px] font-bold tracking-widest uppercase">
                En vivo
              </div>
            )}

            <h1 className="font-headline text-3xl font-black tracking-tighter text-on-surface uppercase leading-none truncate">
              {court.name}
            </h1>
            <p className="font-label text-on-surface-variant text-xs mt-1 uppercase tracking-wider">
              Distrito: {court.district ?? "Madrid"}
            </p>
          </div>

          <button
            onClick={onClose}
            className="bg-surface-container-high px-3 py-2 text-on-surface-variant font-label text-[10px] uppercase tracking-widest"
          >
            Cerrar
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="bg-surface-container-high p-4 flex flex-col justify-between h-24">
            <span className="font-label text-[10px] text-on-surface-variant uppercase tracking-widest">
              Jugadores yendo
            </span>
            <div className="flex items-end justify-between">
              <span className="font-headline text-4xl font-black leading-none">
                {players}
              </span>
              <span className="font-label text-xs text-primary uppercase font-bold">
                {levelLabel}
              </span>
            </div>
          </div>
          <div className="bg-surface-container-high p-4 flex flex-col justify-between h-24">
            <span className="font-label text-[10px] text-on-surface-variant uppercase tracking-widest">
              Edad media
            </span>
            <div className="flex items-end justify-between">
              <span className="font-headline text-4xl font-black leading-none">
                {stats?.avg_age ?? "—"}
              </span>
              <span className="font-label text-[10px] text-on-surface-variant uppercase">
                años
              </span>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="font-label text-[10px] text-on-surface-variant uppercase tracking-widest mb-3">
            Llegada estimada
          </h3>
          <div className="grid grid-cols-4 gap-2">
            {choices.map((c) => {
              const active = c.id === choice;
              return (
                <button
                  key={c.id}
                  onClick={() => setChoice(c.id)}
                  className={
                    active
                      ? "bg-primary/10 text-primary py-4 font-label text-xs font-black transition-all hover:bg-primary/20"
                      : "bg-surface-container-high text-on-surface-variant py-4 font-label text-xs font-bold transition-all hover:bg-surface-container-highest"
                  }
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        {err && (
          <div className="mt-4 bg-error/10 border border-error/30 p-3">
            <div className="font-label text-[10px] uppercase tracking-widest text-error">
              Error
            </div>
            <div className="font-body text-sm text-on-surface">{err}</div>
          </div>
        )}

        <button
          disabled={busy}
          onClick={join}
          className="mt-5 gradient-cta text-on-primary-container py-5 font-headline font-black text-lg tracking-widest uppercase hover:brightness-110 active:scale-[0.98] transition-all w-full disabled:opacity-50 stadium-glow"
        >
          Voy a jugar
        </button>
      </div>
    </div>
  );
}

