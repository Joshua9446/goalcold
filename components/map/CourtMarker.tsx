"use client";

import { activityColor, activityIcon, activityLevel } from "@/utils/activity";
import L from "leaflet";
import { memo, useCallback, useMemo } from "react";
import { Marker, Tooltip } from "react-leaflet";

type Props = {
  courtId: string;
  lat: number;
  lng: number;
  name: string;
  players: number;
  selected: boolean;
  onSelect: (courtId: string) => void;
};

function CourtMarkerComponent({
  courtId,
  lat,
  lng,
  name,
  players,
  selected,
  onSelect,
}: Props) {
  const position = useMemo<[number, number]>(() => [lat, lng], [lat, lng]);

  // El divIcon solo depende de aquello que altera su HTML — players y selected.
  // Reciclar el mismo icono entre renders es la mayor ganancia: Leaflet evita
  // re-parsear HTML y re-pintar el DOM del marker cuando nada relevante cambió.
  const icon = useMemo(() => {
    const level = activityLevel(players);
    const color = activityColor(level);
    const ic = activityIcon(level);
    const hot = players >= 8;

    let size = 36;
    let fontSize = 16;

    if (players >= 13) {
      size = 52;
      fontSize = 24;
    } else if (players >= 8) {
      size = 48;
      fontSize = 20;
    } else if (players >= 4) {
      size = 42;
      fontSize = 18;
    }

    const ringColor = "rgba(255, 255, 255, 0.92)";
    const borderWidth = selected ? 2.5 : 1.75;
    const glowAlpha = hot ? "48" : "28";

    return L.divIcon({
      className: hot ? "marker-hot" : "",
      html: `
      <div style="
        position: relative;
        width: ${size}px;
        height: ${size}px;
        display: flex;
        align-items: center;
        justify-content: center;
      ">
        ${
          hot
            ? `<div style="
                position: absolute;
                inset: -6px;
                border-radius: 9999px;
                border: 2px solid ${color};
                opacity: 0.55;
                animation: markerPulseRing 1.8s cubic-bezier(0.4, 0, 0.2, 1) infinite;
                will-change: transform, opacity;
              "></div>`
            : ""
        }

        <!-- Main marker disk (glow folded into box-shadow) -->
        <div style="
          position: absolute;
          inset: 0;
          background: radial-gradient(circle at 30% 28%, ${color} 0%, ${color}e8 55%, ${color}c8 100%);
          color: #0a0a0a;
          border: ${borderWidth}px solid ${ringColor};
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-family: var(--font-body, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif);
          box-shadow:
            0 0 26px 2px ${color}${glowAlpha},
            0 10px 24px -6px rgba(0, 0, 0, 0.55),
            0 3px 8px rgba(0, 0, 0, 0.35),
            0 0 0 ${selected ? 4 : 0}px ${color}33,
            inset 0 1px 0 rgba(255, 255, 255, 0.35),
            inset 0 -2px 6px rgba(0, 0, 0, 0.18);
          transition: transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1),
                      box-shadow 220ms ease;
          cursor: pointer;
          transform: ${selected ? "scale(1.08)" : "scale(1)"} translateZ(0);
        ">
          <div style="
            position: relative;
            z-index: 2;
            font-size: ${fontSize}px;
            letter-spacing: -0.02em;
            line-height: 1;
            text-shadow: 0 1px 1.5px rgba(255, 255, 255, 0.25);
          ">
            ${hot ? ic : String(players).padStart(2, "0")}
          </div>
        </div>
      </div>
    `,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
  }, [players, selected]);

  const handleClick = useCallback(() => onSelect(courtId), [courtId, onSelect]);

  const eventHandlers = useMemo(() => ({ click: handleClick }), [handleClick]);

  return (
    <Marker position={position} icon={icon} eventHandlers={eventHandlers}>
      <Tooltip direction="top" offset={[0, -12]} opacity={1}>
        <div className="flex flex-col gap-0.5">
          <div className="text-[12.5px] font-semibold tracking-tight text-white">
            {name}
          </div>
          <div className="text-[11px] text-white/65 font-medium">
            {players === 0 ? "Vacía" : `${players} jugadores`}
          </div>
        </div>
      </Tooltip>
    </Marker>
  );
}

export const CourtMarker = memo(CourtMarkerComponent);
