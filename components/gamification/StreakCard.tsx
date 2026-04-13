"use client";

import { useStreaks } from "@/hooks/useStreaks";

export function StreakCard() {
  const { streaks, loading } = useStreaks();

  if (loading) {
    return (
      <div className="bg-surface-container rounded-none border-2 border-primary p-6 animate-pulse h-40" />
    );
  }

  if (!streaks) {
    return null;
  }

  const isActive = streaks.current_streak > 0;

  return (
    <div className="bg-surface-container rounded-none border-2 border-primary p-6 text-center">
      <div className="text-xs text-primary uppercase tracking-[0.2em] font-black mb-2">
        🔥 Racha Actual
      </div>

      <div className="flex items-center justify-center gap-3 mb-6">
        <div
          className={`text-6xl font-black transition-all ${
            isActive ? "text-primary" : "text-outline"
          }`}
        >
          {isActive ? "🔥" : "⚪"}
        </div>
        <div className={`text-5xl font-black ${isActive ? "text-primary" : "text-outline"}`}>
          {streaks.current_streak}
        </div>
      </div>

      {!isActive && (
        <p className="text-sm text-error font-bold mb-4">¡Vuelve a jugar para iniciar racha!</p>
      )}

      <div className="grid grid-cols-3 gap-2 text-center border-t border-outline pt-4 mt-4">
        <div>
          <div className="text-2xl font-black text-primary">{streaks.total_check_ins}</div>
          <div className="text-xs text-on-surface-variant uppercase tracking-[0.1em]">Check-ins</div>
        </div>
        <div>
          <div className="text-2xl font-black text-primary">{streaks.longest_streak}</div>
          <div className="text-xs text-on-surface-variant uppercase tracking-[0.1em]">Máx racha</div>
        </div>
        <div>
          <div className="text-2xl font-black text-primary">
            {streaks.last_check_in_date ? "✓" : "-"}
          </div>
          <div className="text-xs text-on-surface-variant uppercase tracking-[0.1em]">Hoy</div>
        </div>
      </div>
    </div>
  );
}
