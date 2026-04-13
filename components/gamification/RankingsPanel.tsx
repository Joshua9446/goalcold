"use client";

import { useRankings } from "@/hooks/useRankings";

export function RankingsPanel() {
  const { topCheckins, topStreaks, userRank, loading } = useRankings();

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 bg-primary/10 animate-pulse rounded-none" />
        <div className="h-64 bg-primary/10 animate-pulse rounded-none" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* User Rank */}
      {userRank && (
        <div className="bg-gradient-to-br from-primary/20 to-primary/5 border-2 border-primary p-6 rounded-none text-center">
          <div className="text-xs text-primary font-black uppercase tracking-[0.2em] mb-2">
            Tu Posición
          </div>
          <div className="flex items-center justify-center gap-2">
            <div className="text-5xl font-black text-primary">#{userRank.rank}</div>
            <div className="text-right">
              <div className="text-sm text-on-surface-variant">de {userRank.total_users}</div>
              <div className="text-lg font-black text-primary">{userRank.user_percentile}%</div>
            </div>
          </div>
        </div>
      )}

      {/* Top by check-ins */}
      <div>
        <h3 className="font-headline text-xl font-black uppercase mb-3 tracking-tight">
          💯 Top Check-ins
        </h3>
        <div className="space-y-2">
          {topCheckins.length > 0 ? (
            topCheckins.map((player) => (
              <div
                key={player.id}
                className="flex items-center justify-between p-3 bg-surface-container border-l-4 border-primary rounded-none"
              >
                <div>
                  <div className="text-xs text-outline font-black">#{player.rank}</div>
                  <div className="font-headline font-bold">{player.name || "Jugador"}</div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-black text-primary">{player.total_check_ins}</div>
                  <div className="text-xs text-on-surface-variant">checks</div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center text-on-surface-variant p-4">Sin datos</div>
          )}
        </div>
      </div>

      {/* Top by streak */}
      <div>
        <h3 className="font-headline text-xl font-black uppercase mb-3 tracking-tight">
          🔥 Top Rachas
        </h3>
        <div className="space-y-2">
          {topStreaks.length > 0 ? (
            topStreaks.map((player) => (
              <div
                key={player.id}
                className="flex items-center justify-between p-3 bg-surface-container border-l-4 border-orange-500 rounded-none"
              >
                <div>
                  <div className="text-xs text-outline font-black">#{player.rank}</div>
                  <div className="font-headline font-bold">{player.name || "Jugador"}</div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-black text-orange-500">{player.current_streak}</div>
                  <div className="text-xs text-on-surface-variant">🔥 días</div>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center text-on-surface-variant p-4">Sin datos</div>
          )}
        </div>
      </div>
    </div>
  );
}
