"use client";

/**
 * PremiumMapLoader — minimal premium loader.
 * Aim: fast feeling, dark, soft glow. Replaces the previous "tactical" screen.
 */

import { MapPin } from "lucide-react";

export function PremiumMapLoader() {
  return (
    <div className="absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-[#1a1e24] overflow-hidden">
      {/* Soft radial glow — tuned to the app's primary green */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(142,255,113,0.14),transparent_60%)]" />

      {/* Subtle grid */}
      <svg className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.05]" preserveAspectRatio="none">
        <defs>
          <pattern id="map-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M 48 0 L 0 0 0 48" fill="none" stroke="#8eff71" strokeWidth="0.6" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#map-grid)" />
      </svg>

      <div className="relative z-10 flex flex-col items-center gap-6">
        {/* Pulsing pin */}
        <div className="relative w-16 h-16 flex items-center justify-center">
          <span className="absolute inset-0 rounded-full bg-[#8eff71]/20 animate-ping" />
          <span className="absolute inset-2 rounded-full bg-[#8eff71]/25" />
          <div className="relative z-10 w-12 h-12 rounded-full bg-gradient-to-br from-[#8eff71] to-[#49b732] flex items-center justify-center shadow-[0_8px_30px_-4px_rgba(142,255,113,0.55)]">
            <MapPin size={22} strokeWidth={2.5} className="text-[#0d2400]" />
          </div>
        </div>

        {/* Title */}
        <div className="text-center">
          <h2 className="text-[#f5f7fa] text-xl font-semibold tracking-tight">
            Buscando partidos
          </h2>
          <p className="mt-1 text-[12px] text-[#9aa3ad]">
            Madrid · en vivo
          </p>
        </div>

        {/* Sweep bar */}
        <div className="relative w-44 h-1 rounded-full overflow-hidden bg-white/5">
          <div className="loader-sweep" />
        </div>
      </div>
    </div>
  );
}
