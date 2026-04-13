"use client";

import { useState } from "react";
import { Loader, Zap } from "lucide-react";

export function VoyAJugarButton({
  onPress,
  loading = false,
  disabled = false,
}: {
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}) {
  const [pressed, setPressed] = useState(false);

  const handlePress = () => {
    if (disabled || loading) return;
    setPressed(true);
    onPress();
    setTimeout(() => setPressed(false), 150);
  };

  return (
    <div className="fixed bottom-20 left-1/2 transform -translate-x-1/2 z-[500]">
      {/* Outer glow effect */}
      <div
        className={`absolute inset-0 bg-primary rounded-full blur-2xl opacity-40 transition-all duration-300 ${
          pressed ? "scale-150" : "scale-100"
        } ${loading ? "animate-pulse" : ""}`}
        style={{
          width: "100%",
          height: "100%",
          margin: "-12px",
        }}
      />

      {/* Main button */}
      <button
        onClick={handlePress}
        disabled={disabled || loading}
        className={`relative w-20 h-20 bg-primary text-on-primary rounded-full flex items-center justify-center gap-2 flex-col active:scale-95 transition-all font-headline font-bold text-sm tracking-tight border-2 border-primary shadow-[0_0_40px_-5px_rgba(142,255,113,0.6)] hover:shadow-[0_0_60px_-5px_rgba(142,255,113,0.8)] ${
          disabled ? "opacity-50 cursor-not-allowed" : "hover:brightness-110 cursor-pointer"
        } ${pressed ? "scale-90" : "scale-100"}`}
      >
        {loading ? (
          <Loader size={24} className="animate-spin" />
        ) : (
          <>
            <Zap size={24} className="fill-current" />
            <span className="text-[10px] uppercase leading-tight">VOY A</span>
          </>
        )}
      </button>
    </div>
  );
}
