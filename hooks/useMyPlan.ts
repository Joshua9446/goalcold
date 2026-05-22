"use client";

import { supabaseBrowser } from "@/lib/supabase";
import type { Court } from "@/types/court";
import type { IntentTier, LifecycleState } from "@/types/plan";
import { computeLifecycle, tierFromArrivalDelta } from "@/utils/checkin";
import { useSession } from "@/hooks/useSession";
import { useCallback, useEffect, useMemo, useState } from "react";

export type MyPlan = {
  id: string;
  court: Court;
  arrival_time: string;
  created_at: string;
  tier: IntentTier;
  lifecycle: LifecycleState;
};

/**
 * The current user's active plan with the linked court row + derived
 * lifecycle state. Auto-refreshes on plans changes via realtime, and on a
 * 30-second tick to flip lifecycle states (waiting → active → expired).
 */
export function useMyPlan() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const { user } = useSession();
  const [plan, setPlan] = useState<MyPlan | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!user) {
      setPlan(null);
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from("plans")
      .select("id,arrival_time,created_at,court:courts(*)")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.warn("useMyPlan refresh failed", error);
      setPlan(null);
      setLoading(false);
      return;
    }

    if (!data || !data.court) {
      setPlan(null);
      setLoading(false);
      return;
    }

    const row = data as unknown as {
      id: string;
      arrival_time: string;
      created_at: string;
      court: Court;
    };

    const lifecycle = computeLifecycle({
      arrival_time: row.arrival_time,
      created_at: row.created_at,
    });
    const tier = tierFromArrivalDelta(
      new Date(row.created_at).getTime(),
      new Date(row.arrival_time).getTime()
    );

    setPlan({
      id: row.id,
      court: row.court,
      arrival_time: row.arrival_time,
      created_at: row.created_at,
      tier,
      lifecycle,
    });
    setLoading(false);
  }, [supabase, user]);

  useEffect(() => {
    let mounted = true;
    refresh().catch(() => {
      if (mounted) setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [refresh]);

  // Realtime: any change on the user's plan row triggers a refresh.
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`my-plan-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "plans",
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          refresh().catch((e) => console.warn("my-plan refresh failed", e));
        }
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, user, refresh]);

  // Recompute lifecycle every 30s so WAITING → ACTIVE → EXPIRED flips
  // visually even when no realtime event arrives.
  useEffect(() => {
    if (!plan) return;
    const id = setInterval(() => {
      const lifecycle = computeLifecycle({
        arrival_time: plan.arrival_time,
        created_at: plan.created_at,
      });
      if (lifecycle !== plan.lifecycle) {
        setPlan((prev) => (prev ? { ...prev, lifecycle } : prev));
      }
    }, 30 * 1000);
    return () => clearInterval(id);
  }, [plan]);

  return { plan, loading, refresh };
}
