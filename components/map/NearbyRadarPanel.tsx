"use client";

import type { Court, CourtStats } from "@/services/db/types";
import { haversineKm } from "@/utils/geo";

export function NearbyRadarPanel({
  user,
  courts,
  statsByCourt,
  onSelectCourt,
}: {
  user: { lat: number; lng: number } | null;
  courts: Court[];
  statsByCourt: Record<string, CourtStats>;
  onSelectCourt: (court: Court) => void;
}) {
  if (!user) return null;

  const items = courts
    .map((c) => ({
      court: c,
      km: haversineKm(user, { lat: c.latitude, lng: c.longitude }),
      stats: statsByCourt[c.id],
    }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 6);

  return (
    <aside className="absolute top-20 left-4 right-4 z-[700] pointer-events-none">
      <div className="pointer-events-auto bg-surface-container-low/70 backdrop-blur-xl border border-outline-variant/20 shadow-2xl">
        <div className="px-4 py-3 flex items-center justify-between">
          <div>
            <div className="font-label text-[10px] uppercase tracking-[0.2em] text-secondary">
              Radar cercano
            </div>
            <div className="font-headline font-black uppercase tracking-tighter text-on-surface">
              A tu alrededor
            </div>
          </div>
          <div className="font-label text-[10px] uppercase tracking-widest text-outline">
            {items.length} pistas
          </div>
        </div>

        <div className="divide-y divide-outline-variant/20">
          {items.map((i) => (
            <button
              key={i.court.id}
              onClick={() => onSelectCourt(i.court)}
              className="w-full px-4 py-3 flex items-center justify-between hover:bg-surface-container-high transition-colors"
            >
              <div className="min-w-0 text-left">
                <div className="font-headline font-bold uppercase tracking-tight truncate">
                  {i.court.name}
                </div>
                <div className="font-label text-[10px] uppercase tracking-widest text-on-surface-variant">
                  {(i.km).toFixed(1)} km · {i.court.district ?? "Madrid"}
                </div>
              </div>
              <div className="flex items-baseline gap-2 shrink-0">
                <div className="font-headline font-black text-2xl text-on-surface">
                  {i.stats?.players_going ?? 0}
                </div>
                <div className="font-label text-[10px] uppercase tracking-widest text-outline">
                  yendo
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}

