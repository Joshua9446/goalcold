"use client";

import { heartbeatMyPlan } from "@/services/plans";
import { useEffect } from "react";

export function useHeartbeat(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    let stopped = false;
    const tick = () => {
      heartbeatMyPlan().catch((e) => console.warn("heartbeat failed", e));
    };

    tick();
    const id = setInterval(() => {
      if (stopped) return;
      tick();
    }, 3 * 60 * 1000);

    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [enabled]);
}

