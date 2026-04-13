"use client";

import { useEffect, useState } from "react";
import { getUserStreaks, recordCheckIn, type StreakData } from "@/services/gamification";
import { useSession } from "./useSession";

export function useStreaks() {
  const { user } = useSession();
  const [streaks, setStreaks] = useState<StreakData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!user?.id) {
      setLoading(false);
      return;
    }

    let mounted = true;

    getUserStreaks(user.id)
      .then((data) => {
        if (mounted) setStreaks(data);
      })
      .catch((err) => {
        if (mounted) setError(err);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const recordNewCheckIn = async () => {
    if (!user?.id) throw new Error("Not authenticated");

    const result = await recordCheckIn(user.id);

    setStreaks((prev) =>
      prev
        ? {
            ...prev,
            current_streak: result.current_streak,
            longest_streak: result.longest_streak,
            total_check_ins: result.total_check_ins,
            last_check_in_date: new Date().toISOString().split("T")[0],
          }
        : null
    );

    return result;
  };

  return { streaks, loading, error, recordNewCheckIn };
}
