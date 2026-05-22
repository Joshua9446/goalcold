"use client";

import { BottomNav } from "@/components/shell/BottomNav";
import { TopBar } from "@/components/shell/TopBar";
import { AuthGate } from "@/components/auth/AuthGate";
import { MapFiltersProvider } from "@/contexts/MapFiltersContext";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <MapFiltersProvider>
        <div className="relative h-dvh flex flex-col overflow-hidden bg-background text-on-background">
          <TopBar />
          <main className="flex-1 min-h-0 overflow-y-auto">{children}</main>
          <BottomNav />
        </div>
      </MapFiltersProvider>
    </AuthGate>
  );
}
