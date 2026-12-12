"use client";

import React, { useEffect } from "react";
import { Sparkles, X } from "lucide-react";

interface GrimoireModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function GrimoireModal({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = "max-w-[512px]",
}: GrimoireModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="grimoire-modal-title"
      data-testid="grimoire-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#090F1E]/72 p-4 backdrop-blur-[3px]"
    >
      <div
        className={`grimoire-card animate-modal-card relative w-full ${maxWidthClass} max-h-[90vh] overflow-y-auto p-6`}
      >
        {/* Gold Corner Filigree Accents */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 border-l-2 border-t-2 border-amber-500/45 rounded-tl-sm"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 border-r-2 border-t-2 border-amber-500/45 rounded-tr-sm"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 left-2.5 h-3.5 w-3.5 border-b-2 border-l-2 border-amber-500/45 rounded-bl-sm"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2.5 right-2.5 h-3.5 w-3.5 border-b-2 border-r-2 border-amber-500/45 rounded-br-sm"
        />

        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-3 border-b border-amber-900/12 pb-3.5">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100/90 text-amber-700 ring-1 ring-amber-400/40">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="grimoire-modal-title"
                className="font-arcane text-lg font-bold tracking-[0.025em] text-[#0F172A]"
              >
                {title}
              </h2>
              {subtitle ? (
                <p className="mt-0.5 text-xs text-slate-600">{subtitle}</p>
              ) : null}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-amber-100/70 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        {children}
      </div>
    </div>
  );
}
