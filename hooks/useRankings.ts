"use client";

import { useEffect, useState } from "react";
import {
  getTopPlayersByCheckIns,
  getTopPlayersByStreak,
  getUserRank,
  type RankingUser,
  type UserRank,
} from "@/services/gamification";
import { useSession } from "./useSession";

export function useRankings() {
  const { user } = useSession();
  const [topCheckins, setTopCheckins] = useState<RankingUser[]>([]);
  const [topStreaks, setTopStreaks] = useState<RankingUser[]>([]);
  const [userRank, setUserRank] = useState<UserRank | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    let mounted = true;

    Promise.all([
      getTopPlayersByCheckIns(10),
      getTopPlayersByStreak(10),
      getUserRank(user.id),
    ])
      .then(([checkins, streaks, rank]) => {
        if (mounted) {
          setTopCheckins(checkins);
          setTopStreaks(streaks);
          setUserRank(rank);
        }
      })
      .catch((err) => {
        console.warn("Error loading rankings:", err);
        if (mounted) {
          setTopCheckins([]);
          setTopStreaks([]);
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  return { topCheckins, topStreaks, userRank, loading };
}
