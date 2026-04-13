"use client";

import { useEffect, useState } from "react";
import { getCourtStats } from "@/services/plans";
import type { CourtStats } from "@/types/stats";

export function useCourtStats() {
  const [stats, setStats] = useState<Record<string, CourtStats>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let mounted = true;

    getCourtStats()
      .then((data) => {
        if (!mounted) return;
        setStats(data);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err);
      })
      .finally(() => {
        if (!mounted) return;
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return { stats, loading, error };
}
