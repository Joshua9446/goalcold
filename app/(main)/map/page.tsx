"use client";

import dynamic from "next/dynamic";

const MadridMapScreen = dynamic(
  () => import("@/components/map/MadridMapScreen").then((m) => m.MadridMapScreen),
  { ssr: false }
);

export default function MapPage() {
  return <MadridMapScreen />;
}

