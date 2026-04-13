"use client";

import { useEffect, useState } from "react";
import { getCourts } from "@/services/courts";
import type { Court } from "@/types/court";

export function useCourts() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    let mounted = true;

    getCourts()
      .then((data) => {
        if (!mounted) return;
        setCourts(data);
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

  return { courts, loading, error };
}
