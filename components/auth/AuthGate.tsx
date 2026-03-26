"use client";

import { useSession } from "@/hooks/useSession";
import { ensureUserProfile } from "@/services/users";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { session, loading } = useSession();

  useEffect(() => {
    if (!loading && !session) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [loading, session, router, pathname]);

  useEffect(() => {
    if (!loading && session) {
      ensureUserProfile().catch((e) => console.warn("ensureUserProfile failed", e));
    }
  }, [loading, session]);

  if (!session) {
    return (
      <div className="min-h-dvh bg-surface text-on-surface flex items-center justify-center">
        <div className="bg-surface-container-low px-6 py-5 border border-outline-variant/30 w-[min(420px,92vw)]">
          <div className="font-label text-[10px] uppercase tracking-[0.3em] text-outline">
            GoalCold / Madrid
          </div>
          <div className="mt-2 font-headline font-black text-3xl tracking-tighter uppercase text-primary">
            Cargando sesión
          </div>
          <div className="mt-3 h-1 bg-surface-container-high">
            <div className="h-full w-1/2 bg-primary animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

