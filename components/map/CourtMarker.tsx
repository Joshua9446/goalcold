"use client";

import type { CourtStats } from "@/services/db/types";
import { activityColor, activityLevel } from "@/utils/activity";
import L from "leaflet";
import { Marker, Tooltip } from "react-leaflet";

export function CourtMarker({
  position,
  name,
  stats,
  selected,
  onClick,
}: {
  position: [number, number];
  name: string;
  stats: CourtStats | undefined;
  selected: boolean;
  onClick: () => void;
}) {
  const players = stats?.players_going ?? 0;
  const level = activityLevel(players);
  const color = activityColor(level);
  const hot = stats?.hot ?? false;

  const size = players >= 10 ? 44 : players >= 4 ? 38 : 32;
  const glow = hot ? `0 0 30px ${color}99` : `0 0 18px ${color}66`;

  const icon = L.divIcon({
    className: "",
    html: `
      <div style="
        position: relative;
        width: ${size}px;
        height: ${size}px;
        display: grid;
        place-items: center;
        background: ${color};
        color: #0d6100;
        font-weight: 900;
        font-family: var(--font-headline);
        box-shadow: ${glow};
        border: ${selected ? "2px" : "0px"} solid #ffffff;
      ">
        ${hot ? `<div style="
          position:absolute;
          inset:-10px;
          border-radius:9999px;
          background:${color};
          opacity:0.12;
          filter: blur(2px);
          animation: pulse 1.8s ease-in-out infinite;
        "></div>` : ""}
        <div style="position:absolute; inset:0; opacity:${players > 0 ? 0.18 : 0.08}; background:#000000;"></div>
        <div style="position:relative; z-index:2; font-size:${players >= 10 ? 18 : 14}px; letter-spacing:-0.04em;">
          ${String(players).padStart(2, "0")}
        </div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

  return (
    <Marker
      position={position}
      icon={icon}
      eventHandlers={{
        click: onClick,
      }}
    >
      <Tooltip direction="top" offset={[0, -10]} opacity={0.9}>
        {name}
      </Tooltip>
    </Marker>
  );
}

