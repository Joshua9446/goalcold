"use client";

import { CourtDetailSheet } from "@/components/map/CourtDetailSheet";
import { CourtMarker } from "@/components/map/CourtMarker";
import { NearbyRadarPanel } from "@/components/map/NearbyRadarPanel";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useHeartbeat } from "@/hooks/useHeartbeat";
import { fetchCourtsMadrid } from "@/services/courts";
import type { Court, CourtStats } from "@/services/db/types";
import { fetchCourtStats } from "@/services/plans";
import { supabaseBrowser } from "@/services/supabase/browser";
import L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";

const MADRID_CENTER: [number, number] = [40.4168, -3.7038];

function RecenterButton({ target }: { target: [number, number] | null }) {
  const map = useMap();
  return (
    <button
      onClick={() => {
        if (!target) return;
        map.setView(target, Math.max(map.getZoom(), 14), { animate: true });
      }}
      className="fixed bottom-28 right-5 z-[800] w-14 h-14 bg-primary text-on-primary shadow-[0_0_40px_-5px_rgba(142,255,113,0.4)] flex items-center justify-center active:scale-95 transition-all"
      aria-label="Recentrar"
      title="Recentrar"
    >
      <span className="text-2xl leading-none">⌖</span>
    </button>
  );
}

function FixLeafletIcons() {
  // Avoid missing default marker icons in bundlers.
  // We use DivIcons for courts, but keep Leaflet internals clean.
  useEffect(() => {
    // @ts-expect-error - internal
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl:
        "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
      iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
      shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
    });
  }, []);
  return null;
}

export function MadridMapScreen() {
  const supabase = useMemo(() => supabaseBrowser(), []);
  const geo = useGeolocation();
  useHeartbeat(true);

  const [courts, setCourts] = useState<Court[]>([]);
  const [statsByCourt, setStatsByCourt] = useState<Record<string, CourtStats>>(
    {}
  );
  const [selected, setSelected] = useState<Court | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshStats = async () => {
    const next = await fetchCourtStats();
    setStatsByCourt(next);
  };

  useEffect(() => {
    let mounted = true;

    Promise.all([fetchCourtsMadrid(), fetchCourtStats()])
      .then(([c, s]) => {
        if (!mounted) return;
        setCourts(c);
        setStatsByCourt(s);
        const wanted = localStorage.getItem("gc:selectedCourtId");
        if (wanted) {
          const found = c.find((x) => x.id === wanted) ?? null;
          if (found) setSelected(found);
          localStorage.removeItem("gc:selectedCourtId");
        }
      })
      .catch((e) => console.warn("initial load failed", e))
      .finally(() => {
        if (!mounted) return;
        setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel("plans-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "plans" },
        () => {
          refreshStats().catch((e) => console.warn("refreshStats failed", e));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase]);

  const userPos: [number, number] | null =
    geo.status === "ready" ? [geo.coords.lat, geo.coords.lng] : null;

  const selectedStats = selected ? statsByCourt[selected.id] : undefined;

  return (
    <div className="relative h-[calc(100dvh-72px)] w-full overflow-hidden bg-surface-container-lowest">
      <NearbyRadarPanel
        user={geo.status === "ready" ? { lat: geo.coords.lat, lng: geo.coords.lng } : null}
        courts={courts}
        statsByCourt={statsByCourt}
        onSelectCourt={(c) => setSelected(c)}
      />

      <div className="absolute inset-0">
        <MapContainer
          center={MADRID_CENTER}
          zoom={12}
          zoomControl={false}
          style={{ height: "100%", width: "100%" }}
        >
          <FixLeafletIcons />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          {courts.map((c) => (
            <CourtMarker
              key={c.id}
              position={[c.latitude, c.longitude]}
              name={c.name}
              stats={statsByCourt[c.id]}
              selected={selected?.id === c.id}
              onClick={() => setSelected(c)}
            />
          ))}

          <RecenterButton target={userPos} />
        </MapContainer>
      </div>

      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-surface via-transparent to-surface opacity-70" />

      {loading && (
        <div className="absolute top-20 right-4 z-[900] bg-surface-container-high px-3 py-2 pointer-events-none">
          <div className="font-label text-[9px] uppercase tracking-[0.3em] text-primary">
            Cargando mapa
          </div>
        </div>
      )}

      {selected && (
        <CourtDetailSheet
          court={selected}
          stats={selectedStats}
          onClose={() => setSelected(null)}
          onJoined={() => {
            refreshStats().catch(() => {});
            setSelected(null);
          }}
        />
      )}
    </div>
  );
}

