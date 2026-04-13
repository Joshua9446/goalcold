"use client";

import { useToast } from "@/hooks/useToast";
import { X, CheckCircle, AlertCircle, Info } from "lucide-react";

export function ToastContainer() {
  const { toasts, removeToast } = useToast();

  const getIcon = (type: string) => {
    switch (type) {
      case "success":
        return <CheckCircle size={20} className="text-emerald-500 flex-shrink-0" />;
      case "error":
        return <AlertCircle size={20} className="text-red-500 flex-shrink-0" />;
      case "warning":
        return <AlertCircle size={20} className="text-yellow-500 flex-shrink-0" />;
      case "info":
        return <Info size={20} className="text-blue-500 flex-shrink-0" />;
      default:
        return null;
    }
  };

  const getBackgroundColor = (type: string) => {
    switch (type) {
      case "success":
        return "bg-emerald-950/90 border border-emerald-700/50";
      case "error":
        return "bg-red-950/90 border border-red-700/50";
      case "warning":
        return "bg-yellow-950/90 border border-yellow-700/50";
      case "info":
        return "bg-blue-950/90 border border-blue-700/50";
      default:
        return "bg-surface-container/90 border border-outline-variant/50";
    }
  };

  const getTextColor = (type: string) => {
    switch (type) {
      case "success":
        return "text-emerald-100";
      case "error":
        return "text-red-100";
      case "warning":
        return "text-yellow-100";
      case "info":
        return "text-blue-100";
      default:
        return "text-on-surface";
    }
  };

  return (
    <div className="fixed inset-x-0 bottom-24 z-[500] pointer-events-none mx-auto px-4 flex flex-col gap-3 items-center max-w-sm">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`toast-enter flex items-center gap-3 px-4 py-3 rounded-lg backdrop-blur-sm pointer-events-auto w-full ${getBackgroundColor(
            toast.type
          )} ${getTextColor(toast.type)} shadow-lg transition-all duration-300`}
        >
          <div className="flex-shrink-0">{getIcon(toast.type)}</div>
          <p className="flex-1 font-body text-sm leading-snug">{toast.message}</p>
          <button
            onClick={() => removeToast(toast.id)}
            className="flex-shrink-0 hover:opacity-70 active:opacity-50 transition-opacity p-1"
            aria-label="Close notification"
            type="button"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
