"use client";

import React from "react";
import { CheckCircle2, Info, ShieldAlert, X } from "lucide-react";
import { useToast, type ToastType } from "@/context/ToastContext";

const TOAST_STYLES: Record<
  ToastType,
  {
    wrapper: string;
    icon: React.ReactNode;
  }
> = {
  success: {
    wrapper:
      "bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#2563EB] text-white border border-amber-300/40 shadow-[0_14px_32px_-10px_rgba(37,99,235,0.65)]",
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 text-[#FDE68A]" />,
  },
  info: {
    wrapper:
      "bg-[#1E293B] text-slate-50 border border-sky-400/35 shadow-[0_14px_32px_-10px_rgba(15,23,42,0.55)]",
    icon: <Info className="h-4 w-4 shrink-0 text-[#38BDF8]" />,
  },
  error: {
    wrapper:
      "bg-gradient-to-r from-[#881337] to-[#BE123C] text-white border border-rose-300/45 shadow-[0_14px_32px_-10px_rgba(190,18,60,0.6)]",
    icon: <ShieldAlert className="h-4 w-4 shrink-0 text-rose-200" />,
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div
      aria-live="polite"
      aria-label="Library notifications"
      className="pointer-events-none fixed right-4 top-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-5 sm:top-5"
    >
      {toasts.map((toast) => {
        const style = TOAST_STYLES[toast.type];
        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm font-medium ${style.wrapper} ${
              toast.leaving ? "animate-toast-out" : "animate-toast-in"
            }`}
          >
            <div className="mt-0.5">{style.icon}</div>
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 opacity-75 transition-opacity hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
