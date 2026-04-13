"use client";

import { useSession } from "@/hooks/useSession";
import { ensureUserProfile } from "@/services/users";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { session, loading } = useSession();
  const isMap = pathname.startsWith("/map");

  useEffect(() => {
    if (!loading && !session) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [loading, session, router, pathname]);

  useEffect(() => {
    if (!loading && session) {
      ensureUserProfile().catch((e) => console.warn("ensureUserProfile failed", e));
    }
  }, [loading, session]);

  if (!session) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-surface px-4 text-on-surface">
        <div className="stadium-panel w-[min(460px,92vw)] rounded-[28px] px-6 py-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10">
              <img src="/Logo.svg" alt="GoalCall" className="h-9 w-9 object-contain" />
            </div>
            <div>
              <div className="font-label text-[10px] uppercase tracking-[0.3em] text-outline">
                GoalCall / Madrid
              </div>
              <div className="mt-1 font-headline text-3xl font-black uppercase tracking-tighter text-primary">
                {loading ? "Preparando acceso" : "Redirigiendo"}
              </div>
            </div>
          </div>

          <p className="mt-4 font-body text-sm text-on-surface-variant">
            {isMap
              ? "Estamos cargando tu radar para que entres directo al mapa."
              : "Estamos comprobando tu sesion para llevarte al punto exacto donde lo dejaste."}
          </p>

          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-surface-container-high">
            <div className="h-full w-1/2 rounded-full bg-primary animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
