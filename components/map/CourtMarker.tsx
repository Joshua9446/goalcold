"use client";

import type { CourtStats } from "@/types/stats";
import { activityColor, activityIcon, activityLevel } from "@/utils/activity";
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
  const icon = activityIcon(level);
  const hot = players >= 8;

  // Scale based on activity - more players = bigger marker
  let size = 36;
  let fontSize = 16;
  let shadowBlur = 20;

  if (players >= 13) {
    size = 52;
    fontSize = 24;
    shadowBlur = 40;
  } else if (players >= 8) {
    size = 48;
    fontSize = 20;
    shadowBlur = 35;
  } else if (players >= 4) {
    size = 42;
    fontSize = 18;
    shadowBlur = 25;
  }

  const glow = hot ? `0 0 ${shadowBlur}px ${color}cc` : `0 0 ${shadowBlur * 0.7}px ${color}99`;

  const icon_el = L.divIcon({
    className: "",
    html: `
      <div style="
        position: relative;
        width: ${size}px;
        height: ${size}px;
        display: grid;
        place-items: center;
        background: linear-gradient(135deg, ${color} 0%, ${color}e0 100%);
        color: #000;
        border: ${selected ? "3px" : "2px"} solid #ffffff;
        border-radius: 50%;
        box-shadow: ${glow};
        font-weight: 900;
        font-family: var(--font-headline);
      ">
        ${
          hot
            ? `<div style="
          position:absolute;
          inset:-14px;
          border-radius:9999px;
          background:${color};
          opacity:0.15;
          filter: blur(3px);
          animation: pulse 1.5s ease-in-out infinite;
        "></div>`
            : ""
        }
        <div style="
          position:absolute;
          inset:0;
          background:radial-gradient(circle, rgba(0,0,0,0.1) 0%, rgba(0,0,0,0.3) 100%);
          border-radius:50%;
        "></div>
        <div style="
          position:relative;
          z-index:2;
          font-size:${fontSize}px;
          letter-spacing:-0.05em;
          text-shadow: 0 1px 3px rgba(0,0,0,0.3);
          line-height: 1;
        ">
          ${hot ? icon : String(players).padStart(2, "0")}
        </div>
      </div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });

  return (
    <Marker
      position={position}
      icon={icon_el}
      eventHandlers={{
        click: onClick,
      }}
    >
      <Tooltip direction="top" offset={[0, -10]} opacity={0.95} className="font-headline">
        <div className="flex flex-col gap-1">
          <div className="font-bold">{name}</div>
          <div className="text-xs opacity-80">
            {players === 0 ? "Vacía" : `${players} jugadores`}
          </div>
        </div>
      </Tooltip>
    </Marker>
  );
}

