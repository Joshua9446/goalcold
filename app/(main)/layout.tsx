"use client";

import { BottomNav } from "@/components/shell/BottomNav";
import { TopBar } from "@/components/shell/TopBar";
import { AuthGate } from "@/components/auth/AuthGate";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <div className="relative h-dvh flex flex-col overflow-hidden bg-background text-on-background">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(circle_at_top,rgba(142,255,113,0.14),transparent_60%)]" />
        <TopBar />
        <main className="flex-1 min-h-0 overflow-y-auto">{children}</main>
        <BottomNav />
      </div>
    </AuthGate>
  );
}
