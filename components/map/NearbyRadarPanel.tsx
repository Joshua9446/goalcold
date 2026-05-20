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
        <div className="bg-[#3d3d3d] border border-[#5a5a5a] w-96 mb-2 rounded-lg shadow-2xl">
          {/* Header - Premium */}
          <div className="p-4 border-b border-[#5a5a5a]">
            <div className="font-sans text-[9px] uppercase tracking-[0.15em] text-[#22C55E] mb-2 flex items-center gap-2 font-semibold">
              <span className="material-symbols-outlined text-sm">near_me</span>
              PISTAS CERCANAS
            </div>
            <div className="font-sans text-lg font-bold uppercase tracking-tight text-[#F9FAFB]">
              A tu alrededor
            </div>
          </div>

          {/* Court Cards */}
          <div className="divide-y divide-[#4a4a4a] max-h-64 overflow-y-auto">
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
                  className="w-full p-3 text-left hover:bg-[#4a4a4a]/50 transition-colors active:scale-95 border-l-4"
                  style={{ borderLeftColor: color }}
                >
                  <div className="flex items-start justify-between mb-1">
                    <div className="font-sans text-sm font-semibold uppercase flex-1 text-[#F9FAFB]">
                      {i.court.name}
                    </div>
                    <span className="font-sans text-[8px] uppercase tracking-widest text-[#9CA3AF] font-semibold whitespace-nowrap ml-2">
                      {i.km < 1 ? `${Math.round(i.km * 1000)}m` : `${i.km.toFixed(1)}km`}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs">
                    <span className="flex items-center gap-1 text-[#22C55E] font-bold">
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

          {/* Footer Stats - Premium */}
          <div className="grid grid-cols-2 gap-0 bg-[#4a4a4a] border-t border-[#5a5a5a]">
            <div className="p-3 border-r border-[#4a4a4a]">
              <div className="font-sans text-[8px] uppercase tracking-widest text-[#9CA3AF] mb-1 font-semibold">
                Jugadores
              </div>
              <div className="font-sans text-xl font-bold text-[#22C55E]">
                {activePlayers}
              </div>
            </div>
            <div className="p-3">
              <div className="font-sans text-[8px] uppercase tracking-widest text-[#9CA3AF] mb-1 font-semibold">
                Hot Courts
              </div>
              <div className="font-sans text-xl font-bold text-[#FF3B30]">
                {hotCourts}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Toggle Button (Tab) - Premium */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative w-16 py-3 px-4 bg-[#22C55E] border border-[#22C55E]/60 hover:bg-[#16A34A] transition-all active:scale-95 flex flex-col items-center justify-center gap-2 group text-[#0F1117] rounded-lg shadow-lg hover:shadow-2xl shadow-[#22C55E]/20"
      >
        <span className="material-symbols-outlined text-[#0F1117] text-lg group-hover:scale-110 transition-transform font-bold">
          near_me
        </span>
        <span className="font-sans text-[8px] uppercase tracking-tighter text-[#0F1117] font-bold text-center leading-tight">
          Cercanas
        </span>
        <span className={`material-symbols-outlined text-[#0F1117] text-sm transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}>
          expand_less
        </span>
      </button>
    </div>
  );
}
