"use client";

import { NEARBY_COURTS_MAX_DISPLAY } from "@/utils/constants";
import type { Court } from "@/types/court";
import type { CourtStats } from "@/types/stats";
import { activityColor, activityLabel, activityLevel } from "@/utils/activity";
import { haversineKm } from "@/utils/geo";
import { useState } from "react";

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
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  const items = courts
    .map((c) => ({
      court: c,
      km: haversineKm(user, { lat: c.latitude, lng: c.longitude }),
      stats: statsByCourt[c.id],
    }))
    .sort((a, b) => a.km - b.km)
    .slice(0, NEARBY_COURTS_MAX_DISPLAY);

  const activePlayers = items.reduce((sum, i) => sum + (i.stats?.players_going ?? 0), 0);
  const hotCourts = items.filter(i => (i.stats?.players_going ?? 0) >= 8).length;

  return (
    <div className="fixed bottom-32 left-6 z-[700]">
      {/* Collapsible Panel */}
      <div 
        className={`absolute bottom-0 left-0 transition-all duration-300 ease-out origin-bottom-left transform ${
          isOpen 
            ? "translate-y-0 opacity-100 pointer-events-auto" 
            : "translate-y-full opacity-0 pointer-events-none"
        }`}
      >
        <div className="bg-surface-container-low/95 backdrop-blur-xl border-2 border-primary/20 w-96 mb-2 shadow-[0_-10px_40px_-5px_rgba(0,0,0,0.4)]">
          {/* Header */}
          <div className="p-4 border-b border-outline-variant/10">
            <div className="font-label text-[10px] uppercase tracking-widest text-primary mb-2 flex items-center gap-2">
              <span className="material-symbols-outlined text-sm">near_me</span>
              PISTAS CERCANAS
            </div>
            <div className="font-headline text-lg font-black uppercase tracking-tight text-on-surface">
              A tu alrededor
            </div>
          </div>

          {/* Court Cards */}
          <div className="divide-y divide-outline-variant/10 max-h-64 overflow-y-auto">
            {items.map((i) => {
              const level = activityLevel(i.stats?.players_going ?? 0);
              const color = activityColor(level);
              const label = activityLabel(level);

              return (
                <button
                  key={i.court.id}
                  onClick={() => {
                    onSelectCourt(i.court);
                    setIsOpen(false);
                  }}
                  className="w-full p-3 text-left hover:bg-surface-container/60 transition-colors active:scale-95 border-l-4"
                  style={{ borderLeftColor: color }}
                >
                  <div className="flex items-start justify-between mb-1">
                    <div className="font-headline text-sm font-bold uppercase flex-1">
                      {i.court.name}
                    </div>
                    <span className="font-label text-[8px] uppercase tracking-widest text-primary font-bold whitespace-nowrap ml-2">
                      {i.km < 1 ? `${Math.round(i.km * 1000)}m` : `${i.km.toFixed(1)}km`}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1 text-primary font-bold">
                      <span className="material-symbols-outlined text-sm">groups</span>
                      {i.stats?.players_going ?? 0}
                    </span>
                    <span className="flex items-center gap-1" style={{ color }}>
                      <span className="font-bold">{label}</span>
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Footer Stats */}
          <div className="grid grid-cols-2 gap-0 bg-surface-container-high border-t border-outline-variant/10">
            <div className="p-3 border-r border-outline-variant/10">
              <div className="font-label text-[9px] uppercase tracking-widest text-primary mb-1">
                Jugadores
              </div>
              <div className="font-headline text-xl font-black text-on-surface">
                {activePlayers}
              </div>
            </div>
            <div className="p-3">
              <div className="font-label text-[9px] uppercase tracking-widest text-secondary mb-1">
                Hot Courts
              </div>
              <div className="font-headline text-xl font-black text-secondary">
                {hotCourts}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toggle Button (Tab) */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-16 py-3 px-4 bg-surface-container-low/95 backdrop-blur-xl border-2 border-primary/20 hover:border-primary/50 transition-all active:scale-95 flex flex-col items-center justify-center gap-2 group"
      >
        <span className="material-symbols-outlined text-primary text-lg group-hover:scale-110 transition-transform">
          near_me
        </span>
        <span className="font-label text-[9px] uppercase tracking-tighter text-primary font-bold text-center leading-tight">
          Cercanas
        </span>
        <span className={`material-symbols-outlined text-primary text-sm transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}>
          expand_less
        </span>
      </button>
    </div>
  );
}
