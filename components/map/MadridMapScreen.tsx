"use client";

import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from "@/utils/constants";
import { CourtDetailSheet } from "@/components/map/CourtDetailSheet";
import { CourtMarker } from "@/components/map/CourtMarker";
import { VoyAJugarButton } from "@/components/map/VoyAJugarButton";
import { MapFiltersPanel } from "@/components/map/MapFiltersPanel";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useHeartbeat } from "@/hooks/useHeartbeat";
import { useToast } from "@/hooks/useToast";
import { useMapFilters } from "@/hooks/useMapFilters";
import { getCourts } from "@/services/courts";
import type { Court } from "@/types/court";
import type { CourtStats } from "@/types/stats";
import { getCourtStats, createPlan } from "@/services/plans";
import { supabaseBrowser } from "@/lib/supabase";
import { haversineKm } from "@/utils/geo";
import { Crosshair } from "lucide-react";
import { PremiumMapLoader } from "@/components/map/PremiumMapLoader";
import L from "leaflet";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";

const MADRID_CENTER: [number, number] = [DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng];

// Distritos de Madrid - fallback si no hay courts cargados
const DEFAULT_MADRID_DISTRICTS = [
  "Centro",
  "Chamberí",
  "Vallecas",
  "Malasaña",
  "Salamanca",
  "Retiro",
  "Moncloa",
  "Hortaleza",
  "Carabanchel",
  "Usera",
];

// Pulsing animation for hot courts
const hotCourtStyle = `
  @keyframes pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.5;
    }
  }
  .pulse {
    animation: pulse 1.5s ease-in-out infinite;
  }
`;

function RecenterButton({ target }: { target: [number, number] | null }) {
  const map = useMap();
  return (
    <button
      onClick={() => {
        if (!target) return;
        map.setView(target, Math.max(map.getZoom(), 14), { animate: true });
      }}
      className="fixed bottom-24 right-6 z-[500] w-12 h-12 bg-primary text-on-primary shadow-[0_0_40px_-5px_rgba(142,255,113,0.6)] flex items-center justify-center active:scale-95 transition-all hover:brightness-110 border-2 border-primary rounded-lg"
      aria-label="Recentrar"
      title="Recentrar en mi ubicación"
    >
      <Crosshair size={20} />
    </button>
  );
}

function FixLeafletIcons() {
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
  const { showToast } = useToast();
  const mapFilters = useMapFilters();
  useHeartbeat(true);

  const [courts, setCourts] = useState<Court[]>([]);
  const [statsByCourt, setStatsByCourt] = useState<Record<string, CourtStats>>({});
  const [selected, setSelected] = useState<Court | null>(null);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const refreshStats = useCallback(async () => {
    const next = await getCourtStats();
    setStatsByCourt(next);
  }, []);

  // Initial data load
  useEffect(() => {
    let mounted = true;

    Promise.all([getCourts(), getCourtStats()])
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

  // Real-time updates
  useEffect(() => {
    const channel = supabase
      .channel("plans-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "plans" }, () => {
        refreshStats().catch((e) => console.warn("refreshStats failed", e));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, refreshStats]);

  const userPos: [number, number] | null =
    geo.status === "ready" ? [geo.coords.lat, geo.coords.lng] : null;

  const selectedStats = selected ? statsByCourt[selected.id] : undefined;

  // Calculate distance to selected court
  const distanceToSelected = useMemo(() => {
    if (!selected || !userPos) return undefined;
    return haversineKm(
      { lat: userPos[0], lng: userPos[1] },
      { lat: selected.latitude, lng: selected.longitude }
    );
  }, [selected, userPos]);

  // Calcular distritos únicos disponibles
  const availableDistricts = useMemo(() => {
    const courtsDistricts = Array.from(new Set(courts.map((c) => c.district).filter(Boolean))).sort() as string[];
    // Usar distritos de courts si hay, sino usar fallback
    return courtsDistricts.length > 0 ? courtsDistricts : DEFAULT_MADRID_DISTRICTS;
  }, [courts]);

  // Aplicar filtros a los courts
  const filteredCourts = useMemo(() => {
    return mapFilters.filterCourts(courts, statsByCourt, userPos);
  }, [courts, statsByCourt, userPos, mapFilters]);

  // Handle VOY A JUGAR button press
  const handleVoyAJugar = async () => {
    if (!selected) return;
    setJoiningId(selected.id);
    try {
      await createPlan({ courtId: selected.id, choice: "now" });
      showToast(`¡Te uniste a ${selected.name}! 🎉`, "success", 3000);
      refreshStats().catch(() => {});
      setSelected(null);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Error al unirse a la pista";
      showToast(message, "error", 4000);
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <>
      <style>{hotCourtStyle}</style>

      <main className="relative flex-1 w-full overflow-hidden bg-surface h-[calc(100dvh-72px)]">
        {/* Loading State with Premium Loader */}
        {loading ? (
          <PremiumMapLoader />
        ) : (
          <>
            {/* Map Container */}
            <div className="absolute inset-0 w-full h-full z-0">
              <MapContainer
                center={MADRID_CENTER}
                zoom={DEFAULT_MAP_ZOOM}
                zoomControl={false}
                style={{ height: "100%", width: "100%" }}
              >
                <FixLeafletIcons />

                {/* Carto Dark Matter Tiles - Dark theme */}
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
                  url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
                  maxZoom={19}
                />

                {/* Marker Clustering */}
                <MarkerClusterGroup
                  chunkedLoading
                  maxClusterRadius={80}
                  iconCreateFunction={(cluster: { getChildCount: () => number }) => {
                    const count = cluster.getChildCount();
                    const size = count > 100 ? 45 : count > 50 ? 40 : 35;
                    return L.divIcon({
                      html: `
                        <div style="
                          width: ${size}px;
                          height: ${size}px;
                          background: linear-gradient(135deg, #8eff71, #ffeb3b);
                          border: 2px solid white;
                          border-radius: 50%;
                          display: flex;
                          align-items: center;
                          justify-content: center;
                          font-weight: bold;
                          color: #0e0e0e;
                          font-size: ${size > 40 ? 14 : 12}px;
                          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
                        ">
                          ${count}
                        </div>
                      `,
                      iconSize: [size, size],
                      iconAnchor: [size / 2, size / 2],
                      className: "",
                    });
                  }}
                >
                  {/* Individual Court Markers */}
                  {filteredCourts.map((c) => (
                    <CourtMarker
                      key={c.id}
                      position={[c.latitude, c.longitude]}
                      name={c.name}
                      stats={statsByCourt[c.id]}
                      selected={selected?.id === c.id}
                      onClick={() => setSelected(c)}
                    />
                  ))}
                </MarkerClusterGroup>

                {/* Recenter Button */}
                <RecenterButton target={userPos} />
              </MapContainer>
            </div>

            {/* Location Label */}
            <div className="absolute top-2 left-6 z-[500] pointer-events-none">
              <div className="bg-surface-container-high/95 backdrop-blur-sm px-3 py-1 flex items-center gap-2 border-l-4 border-primary">
                <span className="w-2 h-2 bg-primary animate-pulse"></span>
                <span className="font-label text-[10px] text-primary uppercase tracking-[0.2em]">EN VIVO / MADRID</span>
              </div>
            </div>

            {/* Filters Panel */}
            <MapFiltersPanel
              filters={mapFilters.filters}
              isOpen={mapFilters.isOpen}
              onClose={() => mapFilters.setIsOpen(false)}
              onSetDistricts={mapFilters.setDistricts}
              onSetAgeRange={mapFilters.setAgeRange}
              onSetActivityLevels={mapFilters.setActivityLevels}
              onSetMaxDistance={mapFilters.setMaxDistance}
              onReset={mapFilters.reset}
              availableDistricts={availableDistricts}
              activeFilterCount={mapFilters.activeFilterCount}
            />

            {/* Filters Toggle Button */}
            {!mapFilters.isOpen && (
              <button
                onClick={() => mapFilters.setIsOpen(true)}
                className="fixed top-2 right-24 z-[400] w-8 h-8 bg-surface-container-high/95 backdrop-blur-sm border border-primary hover:bg-primary/20 transition-all active:scale-95 flex items-center justify-center rounded"
                title="Abrir filtros"
              >
                <svg className="w-3 h-3 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                {mapFilters.activeFilterCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-on-primary text-[10px] font-bold rounded-full flex items-center justify-center">
                    {mapFilters.activeFilterCount}
                  </span>
                )}
              </button>
            )}

            {/* VOY A JUGAR Floating Button */}
            {selected ? (
              <VoyAJugarButton
                onPress={handleVoyAJugar}
                loading={joiningId === selected.id}
                disabled={!selected}
              />
            ) : null}

            {/* Court Detail Sheet */}
            {selected && (
              <CourtDetailSheet
                court={selected}
                stats={selectedStats}
                distance={distanceToSelected}
                onClose={() => setSelected(null)}
                onJoined={() => {
                  refreshStats().catch(() => {});
                  setSelected(null);
                }}
              />
            )}
          </>
        )}
      </main>
    </>
  );
}

