"use client";

import { AuthPanel } from "@/components/auth/AuthPanel";
import { useSession } from "@/hooks/useSession";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const { session, loading } = useSession();
  const [next, setNext] = useState("/map");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const value = new URLSearchParams(window.location.search).get("next") || "/map";
    setNext(value);
  }, []);

  useEffect(() => {
    if (!loading && session) router.replace(next);
  }, [loading, session, router, next]);

  return (
    <div className="min-h-dvh w-full bg-surface text-on-surface">
      <AuthPanel />
    </div>
  );
}
