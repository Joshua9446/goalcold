"use client";

import { HEARTBEAT_INTERVAL_MS } from "@/utils/constants";
import { updateHeartbeat } from "@/services/plans";
import { useEffect } from "react";

export function useHeartbeat(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;

    let stopped = false;
    const tick = () => {
      updateHeartbeat().catch((e) => console.warn("heartbeat failed", e));
    };

    tick();
    const id = setInterval(() => {
      if (stopped) return;
      tick();
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [enabled]);
}

