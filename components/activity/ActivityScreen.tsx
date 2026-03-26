"use client";

import { fetchCourtsMadrid } from "@/services/courts";
import type { Court, CourtStats } from "@/services/db/types";
import { fetchCourtStats } from "@/services/plans";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

export function ActivityScreen() {
  const router = useRouter();
  const [courts, setCourts] = useState<Court[]>([]);
  const [statsByCourt, setStatsByCourt] = useState<Record<string, CourtStats>>(
    {}
  );

  useEffect(() => {
    let mounted = true;
    Promise.all([fetchCourtsMadrid(), fetchCourtStats()])
      .then(([c, s]) => {
        if (!mounted) return;
        setCourts(c);
        setStatsByCourt(s);
      })
      .catch((e) => console.warn("activity load failed", e));
    return () => {
      mounted = false;
    };
  }, []);

  const trending = useMemo(() => {
    const byId = new Map(courts.map((c) => [c.id, c]));
    return Object.values(statsByCourt)
      .map((s) => ({ stats: s, court: byId.get(s.court_id) }))
      .filter((x): x is { stats: CourtStats; court: Court } => Boolean(x.court))
      .sort((a, b) => b.stats.players_going - a.stats.players_going)
      .slice(0, 30);
  }, [courts, statsByCourt]);

  return (
    <div className="min-h-[calc(100dvh-72px)] bg-surface text-on-surface pb-28">
      <section className="px-5 py-7 bg-surface-container-low flex flex-col gap-1">
        <span className="font-label text-primary text-xs uppercase tracking-[0.2em]">
          Radar en vivo
        </span>
        <h2 className="font-headline text-5xl font-black uppercase tracking-tighter leading-none">
          Actividad
          <br />
          Tendencia
        </h2>
      </section>

      <div className="px-4 pt-4 space-y-3">
        {trending.length === 0 ? (
          <div className="bg-surface-container-high p-5">
            <div className="font-label text-[10px] uppercase tracking-widest text-outline">
              Sin datos aún
            </div>
            <div className="mt-2 font-body text-on-surface-variant">
              Entra al mapa y marca “Voy a jugar” para encender la ciudad.
            </div>
          </div>
        ) : (
          trending.map(({ court, stats }, idx) => (
            <button
              key={court.id}
              onClick={() => {
                localStorage.setItem("gc:selectedCourtId", court.id);
                router.push("/map");
              }}
              className="w-full group relative bg-surface-container-high flex overflow-hidden min-h-[140px]"
            >
              <div
                className={
                  "w-2 shrink-0 transition-all " +
                  (idx < 3 ? "bg-secondary group-hover:w-3" : "bg-primary group-hover:w-3")
                }
              />
              <div className="flex-1 p-5 flex flex-col justify-between">
                <div className="flex justify-between items-start gap-3">
                  <div className="min-w-0 text-left">
                    <span className="font-label text-[10px] text-secondary font-bold uppercase tracking-widest mb-1 flex items-center gap-1">
                      <span className="w-2 h-2 bg-secondary rounded-full animate-pulse" />
                      En vivo
                    </span>
                    <h3 className="font-headline text-2xl font-black leading-tight uppercase truncate">
                      {court.name}
                    </h3>
                    <span className="font-label text-xs text-on-surface-variant">
                      Distrito: {court.district ?? "Madrid"}
                    </span>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-headline text-5xl font-black text-on-surface leading-none block">
                      {stats.players_going}
                    </span>
                    <span className="font-label text-[10px] text-on-surface-variant uppercase tracking-tighter">
                      Jugadores
                    </span>
                  </div>
                </div>
                <div className="flex justify-between items-end mt-4">
                  <div className="flex items-center gap-2">
                    <span className="font-label text-[10px] text-on-surface-variant uppercase tracking-widest">
                      Edad media:
                    </span>
                    <span className="font-label text-[10px] text-primary font-black uppercase tracking-widest">
                      {stats.avg_age ?? "—"}
                    </span>
                  </div>
                  <div className="bg-primary text-on-primary font-label text-[10px] font-black uppercase px-4 py-2 hover:brightness-110 transition-all">
                    Ver
                  </div>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

