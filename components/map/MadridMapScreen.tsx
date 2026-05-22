"use client";

import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from "@/utils/constants";
import { CourtDetailSheet } from "@/components/map/CourtDetailSheet";
import { CourtMarker } from "@/components/map/CourtMarker";
import { MapFiltersPanel } from "@/components/map/MapFiltersPanel";
import { useGeolocation } from "@/hooks/useGeolocation";
import { useMapFiltersContext } from "@/contexts/MapFiltersContext";
import { getCourts } from "@/services/courts";
import type { Court } from "@/types/court";
import type { CourtStats } from "@/types/stats";
import { getCourtStats } from "@/services/plans";
import { supabaseBrowser } from "@/lib/supabase";
import { haversineKm } from "@/utils/geo";
import { Crosshair } from "lucide-react";
import { PremiumMapLoader } from "@/components/map/PremiumMapLoader";
import {
  SEARCH_OPEN_CHANGE_EVENT,
  SEARCH_SELECT_EVENT,
  type SearchOpenChangeDetail,
  type SearchSelectDetail,
} from "@/components/shell/SearchBar";
import L from "leaflet";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MapContainer, Pane, TileLayer, useMap, useMapEvents } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";

// ─────────────────────────────────────────────────────────────────────────
// Capa unificada de labels (CartoDB dark_only_labels) — incluye nombres
// de calles, barrios y distritos en una sola fuente. Opacidad controlada
// por zoom para mantener el mapa silencioso en zoom bajo y revelar la
// jerarquía gradualmente al acercarse. Las canchas siempre dominan
// visualmente: los labels son contexto, no protagonista.
//   · zoom < 12   → sin labels (mapa limpio, solo canchas)
//   · zoom 12-13  → distritos principales se insinúan
//   · zoom 13-14  → arterias principales + distritos
//   · zoom 14-16  → calles principales y secundarias controladas
//   · zoom > 16   → mayor detalle
// ─────────────────────────────────────────────────────────────────────────
function labelsOpacityForZoom(zoom: number): number {
  if (zoom < 12) return 0;
  if (zoom < 13) return 0.55;
  if (zoom < 14) return 0.72;
  if (zoom < 15) return 0.82;
  if (zoom < 16) return 0.9;
  if (zoom < 17) return 0.95;
  return 1.0;
}

function MapLabelsLayer() {
  const map = useMap();
  const [opacity, setOpacity] = useState<number>(() =>
    labelsOpacityForZoom(map.getZoom())
  );

  useMapEvents({
    zoomend: () => setOpacity(labelsOpacityForZoom(map.getZoom())),
  });

  return (
    <Pane name="map-labels" style={{ zIndex: 350, pointerEvents: "none" }}>
      <TileLayer
        attribution=""
        url="https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}.png"
        subdomains={["a", "b", "c", "d"]}
        maxZoom={19}
        maxNativeZoom={19}
        opacity={opacity}
        updateWhenZooming={false}
        updateWhenIdle={false}
        keepBuffer={12}
        updateInterval={60}
        crossOrigin="anonymous"
      />
    </Pane>
  );
}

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

// Cluster icon factory — stateless. Definida a nivel módulo para que su
// referencia sea estable; así MarkerClusterGroup no recrea su estado interno
// al cambiar stats en realtime.
function clusterIconCreate(cluster: { getChildCount: () => number }) {
  const count = cluster.getChildCount();
  const size = count > 100 ? 54 : count > 50 ? 48 : 42;
  return L.divIcon({
    html: `
      <div style="
        position: relative;
        width: ${size}px;
        height: ${size}px;
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        <div style="
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 30% 28%, #a8ff8c 0%, #8eff71 55%, #5cd13d 100%);
          border: 1.75px solid rgba(255, 255, 255, 0.92);
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          color: #0d2400;
          font-size: ${size > 46 ? 16 : 14}px;
          box-shadow:
            0 0 26px 2px rgba(142, 255, 113, 0.32),
            0 12px 28px -8px rgba(0, 0, 0, 0.6),
            0 4px 10px rgba(0, 0, 0, 0.35),
            inset 0 1px 0 rgba(255, 255, 255, 0.4),
            inset 0 -2px 6px rgba(0, 0, 0, 0.18);
          font-family: var(--font-body, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
          letter-spacing: -0.02em;
          transform: translateZ(0);
        ">
          ${count}
        </div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    className: "cluster-icon",
  });
}

function FlyToController({
  target,
  onConsumed,
}: {
  target: [number, number] | null;
  onConsumed: () => void;
}) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    map.flyTo(target, 16, { animate: true, duration: 1.1 });
    onConsumed();
  }, [target, map, onConsumed]);
  return null;
}

function RecenterButton({ target }: { target: [number, number] | null }) {
  const map = useMap();
  return (
    <button
      onClick={() => {
        if (!target) return;
        map.setView(target, Math.max(map.getZoom(), 14), { animate: true, duration: 0.8 });
      }}
      className="fixed bottom-24 right-6 z-[500] w-12 h-12 bg-[rgba(14,14,14,0.55)] backdrop-blur-xl text-primary border border-primary/45 shadow-[0_8px_28px_-8px_rgba(0,0,0,0.7),0_0_16px_-4px_rgba(142,255,113,0.45),inset_0_1px_0_rgba(255,255,255,0.08)] flex items-center justify-center active:scale-90 transition-all hover:bg-[rgba(14,14,14,0.7)] hover:border-primary/70 hover:shadow-[0_10px_32px_-6px_rgba(0,0,0,0.75),0_0_22px_-2px_rgba(142,255,113,0.65),inset_0_1px_0_rgba(255,255,255,0.12)] duration-200 rounded-full"
      aria-label="Recentrar"
      title="Recentrar en mi ubicación"
    >
      <Crosshair size={20} strokeWidth={2.2} />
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
  const mapFilters = useMapFiltersContext();

  const [courts, setCourts] = useState<Court[]>([]);
  const [statsByCourt, setStatsByCourt] = useState<Record<string, CourtStats>>({});
  const [selected, setSelected] = useState<Court | null>(null);
  const [loading, setLoading] = useState(true);
  const [flyTarget, setFlyTarget] = useState<[number, number] | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    function onSearchOpenChange(e: Event) {
      const detail = (e as CustomEvent<SearchOpenChangeDetail>).detail;
      setSearchOpen(Boolean(detail?.open));
    }
    window.addEventListener(SEARCH_OPEN_CHANGE_EVENT, onSearchOpenChange);
    return () =>
      window.removeEventListener(SEARCH_OPEN_CHANGE_EVENT, onSearchOpenChange);
  }, []);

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

  // Listen for court selections coming from the global SearchBar
  useEffect(() => {
    const onSearchSelect = (e: Event) => {
      const detail = (e as CustomEvent<SearchSelectDetail>).detail;
      if (!detail?.courtId) return;
      const court = courts.find((c) => c.id === detail.courtId);
      if (!court) return;
      setSelected(court);
      setFlyTarget([court.latitude, court.longitude]);
    };
    window.addEventListener(SEARCH_SELECT_EVENT, onSearchSelect);
    return () => window.removeEventListener(SEARCH_SELECT_EVENT, onSearchSelect);
  }, [courts]);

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

  // Aplicar filtros a los courts. Dependemos sólo de filterCourts (estable
  // mientras los filtros no cambien) en vez del objeto mapFilters completo,
  // que se recrea en cada render del provider y dispararía un refiltrado de
  // ~1.300 courts cada vez que cambia, por ejemplo, isOpen.
  const filterCourts = mapFilters.filterCourts;
  const filteredCourts = useMemo(() => {
    return filterCourts(courts, statsByCourt, userPos);
  }, [courts, statsByCourt, userPos, filterCourts]);

  // Handler estable de selección por id — permite a CourtMarker estar
  // memoizado y mantener idéntica la prop onSelect entre renders.
  const handleSelectCourt = useCallback(
    (courtId: string) => {
      const found = courts.find((c) => c.id === courtId);
      if (found) setSelected(found);
    },
    [courts]
  );

  const handleFlyConsumed = useCallback(() => setFlyTarget(null), []);

  // Total de jugadores activos en vivo en Madrid (suma de planes activos)
  const liveCount = useMemo(
    () =>
      Object.values(statsByCourt).reduce(
        (sum, s) => sum + (s?.players_going ?? 0),
        0
      ),
    [statsByCourt]
  );

  return (
    <>
      <style>{hotCourtStyle}</style>

      <main className="relative w-full h-full overflow-hidden bg-surface">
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
                minZoom={9}
                maxZoom={19}
                zoomControl={false}
                zoomSnap={0.5}
                zoomDelta={1}
                wheelPxPerZoomLevel={38}
                wheelDebounceTime={20}
                zoomAnimation
                zoomAnimationThreshold={4}
                fadeAnimation
                markerZoomAnimation
                inertia
                inertiaDeceleration={3200}
                easeLinearity={0.18}
                bounceAtZoomLimits={false}
                preferCanvas={false}
                style={{ height: "100%", width: "100%" }}
              >
                <FixLeafletIcons />

                {/* Premium dark-gray base — CartoDB Dark Matter + CSS filter lifts it
                    to a clean premium gray (see globals.css → .leaflet-tile-pane).
                    Aggressive keepBuffer (10) pre-fetches a wide ring of tiles
                    around the viewport so fast pan/zoom doesn't hit cold cache. */}
                {/* updateWhenIdle={false} → tiles se piden mientras paneas,
                    no sólo cuando paras. Es lo que mata los "cuadros gris"
                    al mover rápido. updateWhenZooming sigue en false porque
                    pedir tiles a mitad de zoom-animation devuelve tiles a
                    escala equivocada (feo). keepBuffer alto pre-carga un
                    anillo ancho fuera del viewport. */}
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> · <a href="https://carto.com/attributions">CARTO</a>'
                  url="https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}.png"
                  subdomains={["a", "b", "c", "d"]}
                  maxZoom={19}
                  maxNativeZoom={19}
                  keepBuffer={12}
                  updateInterval={60}
                  updateWhenZooming={false}
                  updateWhenIdle={false}
                  crossOrigin="anonymous"
                />

                {/* Capa unificada de labels (calles + distritos + barrios) —
                    opacidad por zoom: invisible en zoom bajo, principales en
                    zoom medio, detalle controlado en zoom alto. Las canchas
                    siempre dominan visualmente. Una sola fuente → sin
                    duplicación de nombres. */}
                <MapLabelsLayer />

                {/* Marker Clustering — iconCreateFunction es estable
                    (módulo) para evitar reinicialización del cluster. */}
                <MarkerClusterGroup
                  chunkedLoading
                  maxClusterRadius={80}
                  iconCreateFunction={clusterIconCreate}
                >
                  {/* Individual Court Markers — pasamos primitivas (lat,
                      lng, players) y un handler estable para que React.memo
                      pueda hacer bail-out en cada update de realtime. */}
                  {filteredCourts.map((c) => (
                    <CourtMarker
                      key={c.id}
                      courtId={c.id}
                      lat={c.latitude}
                      lng={c.longitude}
                      name={c.name}
                      players={statsByCourt[c.id]?.players_going ?? 0}
                      selected={selected?.id === c.id}
                      onSelect={handleSelectCourt}
                    />
                  ))}
                </MarkerClusterGroup>

                {/* Recenter Button */}
                <RecenterButton target={userPos} />

                {/* Programmatic fly-to from the search bar */}
                <FlyToController target={flyTarget} onConsumed={handleFlyConsumed} />
              </MapContainer>

              {/* Premium depth — subtle vignette + top fade for immersion */}
              <div className="map-vignette" />
              <div
                className="pointer-events-none absolute inset-x-0 top-0 h-24 z-[2]"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(14,16,20,0.55) 0%, transparent 100%)",
                }}
              />
            </div>

            {/* Live Players Counter — Madrid (etiqueta LIVE minimalista pegada al borde izquierdo) */}
            <div
              className={`absolute top-3 left-0 z-[420] pointer-events-none transition-opacity duration-75 ${
                mapFilters.isOpen || searchOpen ? "opacity-0" : "opacity-100"
              }`}
            >
              <div className="flex items-center gap-1.5 bg-[rgba(14,14,14,0.82)] backdrop-blur-md pl-2 pr-2.5 py-1 border border-l-0 border-primary/50 shadow-[0_0_10px_-3px_rgba(142,255,113,0.55)]">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping bg-primary opacity-70 rounded-full"></span>
                  <span className="relative inline-flex h-1.5 w-1.5 bg-primary rounded-full shadow-[0_0_4px_rgba(142,255,113,0.9)]"></span>
                </span>
                <span className="font-label text-[9px] font-bold text-primary uppercase tracking-[0.24em] leading-none">
                  Live
                </span>
                <span className="font-headline text-[12px] font-bold leading-none text-on-surface tabular-nums">
                  {liveCount}
                </span>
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

