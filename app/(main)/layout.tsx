"use client";

import { BottomNav } from "@/components/shell/BottomNav";
import { TopBar } from "@/components/shell/TopBar";
import { AuthGate } from "@/components/auth/AuthGate";

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <div className="min-h-dvh flex flex-col bg-background text-on-background">
        <TopBar />
        <main className="flex-1 min-h-0">{children}</main>
        <BottomNav />
      </div>
    </AuthGate>
  );
}

