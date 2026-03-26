"use client";

import { AuthPanel } from "@/components/auth/AuthPanel";
import { useSession } from "@/hooks/useSession";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function LoginPage() {
  const router = useRouter();
  const { session, loading } = useSession();

  useEffect(() => {
    if (!loading && session) router.replace("/map");
  }, [loading, session, router]);

  return (
    <div className="min-h-dvh w-full bg-surface text-on-surface">
      <AuthPanel />
    </div>
  );
}

