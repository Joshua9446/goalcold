"use client";

import { useEffect, useState } from "react";

export type GeoState =
  | { status: "idle" | "loading"; coords: null; error: null }
  | { status: "ready"; coords: { lat: number; lng: number; accuracy: number }; error: null }
  | { status: "error"; coords: null; error: string };

export function useGeolocation() {
  const [state, setState] = useState<GeoState>(() => {
    if (typeof navigator === "undefined") {
      return { status: "idle", coords: null, error: null };
    }
    if (!("geolocation" in navigator)) {
      return {
        status: "error",
        coords: null,
        error: "Geolocalización no disponible",
      };
    }
    return { status: "loading", coords: null, error: null };
  });

  useEffect(() => {
    if (state.status === "error") return;
    if (!("geolocation" in navigator)) return;

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setState({
          status: "ready",
          coords: {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
          },
          error: null,
        });
      },
      (err) => {
        setState({ status: "error", coords: null, error: err.message });
      },
      { enableHighAccuracy: true, maximumAge: 10_000, timeout: 15_000 }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [state.status]);

  return state;
}

