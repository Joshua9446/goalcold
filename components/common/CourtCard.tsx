/**
 * CourtCard - Reusable court information display component
 * 
 * Used in:
 * - Activity trending screen
 * - Nearby radar panel
 * - Court detail views
 */

import type { Court } from "@/types/court";
import type { CourtStats } from "@/types/stats";
import { activityColor, activityLabel, activityLevel } from "@/utils/activity";

interface CourtCardProps {
  court: Court;
  stats?: CourtStats;
  distance?: number; // in km
  onClick?: () => void;
  variant?: "default" | "compact" | "detailed";
  selected?: boolean;
}

export function CourtCard({
  court,
  stats,
  distance,
  onClick,
  variant = "default",
  selected = false,
}: CourtCardProps) {
  const playerCount = stats?.players_going ?? 0;
  const level = activityLevel(playerCount);
  const color = activityColor(level);
  const label = activityLabel(level);

  if (variant === "compact") {
    return (
      <button
        onClick={onClick}
        className={`w-full p-3 text-left hover:bg-surface-container/50 transition-colors active:scale-95 border-l-4 ${
          selected ? "bg-surface-container border-primary" : ""
        }`}
        style={{ borderLeftColor: color }}
      >
        <div className="flex items-start justify-between mb-1">
          <div className="font-headline text-sm font-bold uppercase flex-1 leading-snug line-clamp-2 [text-wrap:balance]">
            {court.name}
          </div>
          {distance !== undefined && (
            <span className="font-label text-[8px] uppercase tracking-widest text-primary font-bold whitespace-nowrap ml-2">
              {distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs">
          <span className="flex items-center gap-1 text-primary font-bold">
            <span className="material-symbols-outlined text-sm">groups</span>
            {playerCount}
          </span>
          <span className="flex items-center gap-1" style={{ color }}>
            <span className="font-bold">{label}</span>
          </span>
        </div>
      </button>
    );
  }

  if (variant === "detailed") {
    return (
      <button
        onClick={onClick}
        className={`w-full p-4 text-left hover:bg-surface-container/50 transition-colors active:scale-95 border-l-4 space-y-2 ${
          selected ? "bg-surface-container border-primary" : ""
        }`}
        style={{ borderLeftColor: color }}
      >
        <div className="flex items-start justify-between">
          <div className="min-w-0 flex-1">
            <h3 className="font-headline text-sm font-bold uppercase leading-snug line-clamp-2 [text-wrap:balance]">
              {court.name}
            </h3>
            <p className="font-label text-xs text-outline-variant uppercase tracking-widest mt-1">
              {court.district || "Madrid"}
            </p>
          </div>
          {distance !== undefined && (
            <span className="font-label text-xs text-primary font-bold whitespace-nowrap">
              {distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 pt-2 border-t border-outline-variant/10">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-lg" style={{ color }}>
              groups
            </span>
            <div>
              <div className="font-label text-[8px] uppercase tracking-widest text-outline-variant">
                Jugadores
              </div>
              <div className="font-headline text-lg font-black" style={{ color }}>
                {playerCount}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="w-2 h-8"
              style={{ backgroundColor: color }}
            />
            <div>
              <div className="font-label text-[8px] uppercase tracking-widest text-outline-variant">
                Actividad
              </div>
              <div className="font-headline text-sm font-bold uppercase" style={{ color }}>
                {label}
              </div>
            </div>
          </div>
        </div>

        {stats?.avg_age !== null && stats?.avg_age !== undefined && (
          <div className="pt-2 border-t border-outline-variant/10">
            <div className="font-label text-[8px] uppercase tracking-widest text-outline-variant">
              Edad promedio
            </div>
            <div className="font-headline text-sm font-bold">{stats.avg_age} años</div>
          </div>
        )}
      </button>
    );
  }

  // Default variant
  return (
    <button
      onClick={onClick}
      className={`w-full p-4 text-left hover:bg-surface-container/50 transition-colors active:scale-95 border-l-4 ${
        selected ? "bg-surface-container border-primary" : ""
      }`}
      style={{ borderLeftColor: color }}
    >
      <div className="flex items-start justify-between mb-2">
        <h3 className="font-headline text-sm font-bold uppercase flex-1 leading-snug line-clamp-2 [text-wrap:balance]">
          {court.name}
        </h3>
        {distance !== undefined && (
          <span className="font-label text-[8px] uppercase tracking-widest text-primary font-bold whitespace-nowrap ml-2">
            {distance < 1 ? `${Math.round(distance * 1000)}m` : `${distance.toFixed(1)}km`}
          </span>
        )}
      </div>
      <div className="flex items-center gap-3 text-xs">
        <span className="flex items-center gap-1 text-primary font-bold">
          <span className="material-symbols-outlined text-sm">groups</span>
          {playerCount}
        </span>
        <span className="flex items-center gap-1" style={{ color }}>
          <span className="font-bold">{label}</span>
        </span>
      </div>
    </button>
  );
}
