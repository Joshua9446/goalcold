"use client";

import { ACTIVITY_DISPLAY_COUNT_INITIAL, ACTIVITY_DISPLAY_COUNT_MAX } from "@/utils/constants";
import { getCourts } from "@/services/courts";
import type { Court } from "@/types/court";
import type { CourtStats } from "@/types/stats";
import { getCourtStats } from "@/services/plans";
import { MyPlanCard } from "@/components/plan/MyPlanCard";
import { RankingsPanel } from "@/components/gamification/RankingsPanel";
import { ActivityListSkeleton } from "@/components/common/SkeletonLoaders";
import { supabaseBrowser } from "@/lib/supabase";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

export function ActivityScreen() {
  const router = useRouter();
  const supabase = useMemo(() => supabaseBrowser(), []);
  const [courts, setCourts] = useState<Court[]>([]);
  const [statsByCourt, setStatsByCourt] = useState<Record<string, CourtStats>>({});
  const [displayCount, setDisplayCount] = useState(ACTIVITY_DISPLAY_COUNT_INITIAL);
  const [tab, setTab] = useState<"trending" | "rankings">("trending");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function refresh() {
      try {
        const [c, s] = await Promise.all([getCourts(), getCourtStats()]);
        if (!mounted) return;
        setCourts(c);
        setStatsByCourt(s);
      } catch (e) {
        console.warn("activity load failed", e);
      } finally {
        if (!mounted) return;
        setLoading(false);
      }
    }

    refresh().catch((e) => console.warn("activity refresh failed", e));

    const channel = supabase
      .channel("activity-plans-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "plans" }, () => {
        refresh().catch((e) => console.warn("activity realtime refresh failed", e));
      })
      .subscribe();

    return () => {
      mounted = false;
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  const trending = useMemo(() => {
    const byId = new Map(courts.map((c) => [c.id, c]));
    return Object.values(statsByCourt)
      .map((s) => ({ stats: s, court: byId.get(s.court_id) }))
      .filter((x): x is { stats: CourtStats; court: Court } => Boolean(x.court))
      .sort((a, b) => b.stats.players_going - a.stats.players_going)
      .slice(0, ACTIVITY_DISPLAY_COUNT_MAX);
  }, [courts, statsByCourt]);

  const topCourt = trending[0];
  const otherCourts = trending.slice(1, displayCount);

  return (
    <main className="pb-24">
      {/* Section Header */}
      <section className="px-6 py-8 bg-surface-container-low flex flex-col gap-1">
        <span className="font-label text-primary text-xs uppercase tracking-[0.2em]">Radar en Vivo</span>
        <h2 className="font-headline text-5xl font-black uppercase tracking-tighter leading-none">
          Actividad
          <br />
          Tendencia
        </h2>
      </section>

      {/* My active plan — quick access + "No voy" cancel */}
      <section className="px-6 pt-4 pb-2 bg-surface-container-low">
        <h3 className="font-label text-[10px] text-outline uppercase tracking-widest mb-3">
          Tu plan
        </h3>
        <MyPlanCard />
      </section>

      {/* Tab Selector */}
      <div className="flex gap-0 px-0 bg-surface-container-low border-b-2 border-outline-variant/20">
        <button
          onClick={() => setTab("trending")}
          className={`flex-1 py-4 px-6 font-headline font-bold uppercase text-sm transition-colors border-b-4 ${
            tab === "trending"
              ? "border-primary text-primary"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          📈 Trending
        </button>
        <button
          onClick={() => setTab("rankings")}
          className={`flex-1 py-4 px-6 font-headline font-bold uppercase text-sm transition-colors border-b-4 ${
            tab === "rankings"
              ? "border-primary text-primary"
              : "border-transparent text-on-surface-variant hover:text-on-surface"
          }`}
        >
          🏆 Rankings
        </button>
      </div>

      {/* Tab Content */}
      {tab === "trending" && (
        <>
          {/* Filters / Tactical Chips */}
          <div className="flex gap-3 px-6 py-4 overflow-x-auto bg-surface-container-low pb-6">
            <button className="bg-primary text-on-primary px-6 py-2 font-label text-xs font-bold uppercase whitespace-nowrap">
              Global
            </button>
            <button className="bg-surface-container-high text-on-surface-variant px-6 py-2 font-label text-xs font-bold uppercase whitespace-nowrap hover:bg-surface-bright transition-colors">
              Madrid Centro
            </button>
            <button className="bg-surface-container-high text-on-surface-variant px-6 py-2 font-label text-xs font-bold uppercase whitespace-nowrap hover:bg-surface-bright transition-colors">
              Vallecas
            </button>
            <button className="bg-surface-container-high text-on-surface-variant px-6 py-2 font-label text-xs font-bold uppercase whitespace-nowrap hover:bg-surface-bright transition-colors">
              Chamberí
            </button>
          </div>

          {/* Trending List */}
          <div className="flex flex-col gap-4 mt-4 px-4">
            {loading ? (
              <ActivityListSkeleton count={5} />
            ) : (
              <>
        {/* Featured Card (Top Trending) */}
        {topCourt && (
          <div className="group relative bg-surface-container-low flex flex-col overflow-hidden border border-outline-variant/10">
            <div className="flex h-full">
              <div className="w-2 bg-secondary shrink-0 group-hover:w-3 transition-all"></div>
              <div className="p-8 flex flex-col flex-1">
                <div className="flex items-center gap-2 mb-4">
                  <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>
                    trending_up
                  </span>
                  <span className="font-label text-[10px] text-secondary font-bold uppercase tracking-widest">Creciendo Rápido</span>
                </div>
                <h3 className="font-headline text-4xl font-black uppercase leading-none mb-2 italic">
                  {topCourt.court.name}
                </h3>
                <p className="font-body text-sm text-on-surface-variant mb-6">
                  Pista con máxima actividad en Madrid. Última actualización hace instantes.
                </p>
                <div className="flex gap-6 items-center">
                  <div className="flex flex-col">
                    <span className="font-headline text-6xl font-black text-primary leading-none">
                      {topCourt.stats.players_going}
                    </span>
                    <span className="font-label text-[10px] text-on-surface-variant uppercase tracking-widest mt-1">
                      Jugadores Activos
                    </span>
                  </div>
                  <div className="h-12 w-[1px] bg-outline-variant"></div>
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-[10px] text-on-surface font-bold uppercase">Edad Media</span>
                    <span className="font-headline text-2xl font-black text-primary">
                      {topCourt.stats.avg_age} años
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Other Trending Courts */}
        {otherCourts.map((item, idx) => (
          <div key={item.court.id} className="group relative bg-surface-container-high flex overflow-hidden min-h-[160px]">
            <div className="w-2 bg-primary shrink-0 group-hover:w-3 transition-all"></div>
            <div className="flex-1 p-5 flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div className="flex flex-col">
                  <span className="font-label text-[10px] text-primary font-bold uppercase tracking-widest mb-1">
                    {idx + 2} en tendencia
                  </span>
                  <h3 className="font-headline text-2xl font-black leading-tight uppercase">
                    {item.court.name}
                  </h3>
                  <span className="font-label text-xs text-on-surface-variant">Distrito: {item.court.district}</span>
                </div>
                <div className="text-right">
                  <span className="font-headline text-5xl font-black text-on-surface leading-none block">
                    {item.stats.players_going}
                  </span>
                  <span className="font-label text-[10px] text-on-surface-variant uppercase tracking-tighter">Jugadores</span>
                </div>
              </div>
              <div className="flex justify-between items-end mt-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-on-surface-variant text-sm">schedule</span>
                  <span className="font-label text-[10px] text-on-surface-variant uppercase">
                    Edad promedio: {item.stats.avg_age}
                  </span>
                </div>
                <button
                  onClick={() => {
                    localStorage.setItem("gc:selectedCourtId", item.court.id);
                    router.push("/map");
                  }}
                  className="bg-surface-container-highest text-primary font-label text-[10px] font-black uppercase px-4 py-2 group-hover:bg-primary group-hover:text-on-primary transition-all"
                >
                  Ver Detalles
                </button>
              </div>
            </div>
          </div>
        ))}
              </>
            )}
          </div>
        </>
      )}

      {/* Rankings Tab */}
      {tab === "rankings" && (
        <div className="px-6 py-8">
          <RankingsPanel />
        </div>
      )}

      {/* Load More */}
      {tab === "trending" && displayCount < trending.length && (
        <div className="mt-12 mb-8 px-6">
          <button
            onClick={() => setDisplayCount(displayCount + 9)}
            className="w-full border-2 border-primary py-4 font-headline text-xl font-black uppercase tracking-widest text-primary hover:bg-primary hover:text-on-primary transition-all"
          >
            Cargar más pistas
          </button>
        </div>
      )}

      {tab === "trending" && trending.length === 0 && (
        <div className="bg-surface-container-low p-12 text-center border-2 border-outline-variant/20">
          <div className="font-label text-xs uppercase tracking-widest text-outline mb-2">SIN DATOS AÚN</div>
          <p className="font-body text-lg text-on-surface-variant">
            Entra al mapa y marca &quot;Voy a jugar&quot; para encender la ciudad.
          </p>
        </div>
      )}
    </main>
  );
}
