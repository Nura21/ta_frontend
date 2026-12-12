"use client";

import React, { useEffect } from "react";
import { Flame, X } from "lucide-react";

interface EvanescoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  itemName: string;
  description?: string;
  isSubmitting?: boolean;
}

export function EvanescoModal({
  isOpen,
  onClose,
  onConfirm,
  itemName,
  description,
  isSubmitting = false,
}: EvanescoModalProps) {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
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
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="evanesco-modal-title"
      data-testid="evanesco-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) {
          onClose();
        }
      }}
      className="animate-modal-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#090F1E]/72 p-4 backdrop-blur-[3px]"
    >
      <div className="grimoire-card animate-modal-card relative w-full max-w-[384px] p-6">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-2.5 top-2.5 h-3 w-3 border-l-2 border-t-2 border-rose-500/40 rounded-tl-sm"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-2.5 top-2.5 h-3 w-3 border-r-2 border-t-2 border-rose-500/40 rounded-tr-sm"
        />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700 ring-1 ring-rose-300/60">
              <Flame className="h-5 w-5" />
            </span>
            <h2
              id="evanesco-modal-title"
              className="font-arcane text-lg font-bold tracking-[0.02em] text-[#9F1239]"
            >
              Cast Evanesco?
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close confirmation modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-800 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
          Are you sure you want to banish{" "}
          <span className="font-semibold text-[#0F172A]">
            &ldquo;{itemName}&rdquo;
          </span>
          ?{" "}
          {description ??
            "This vanishing charm mirrors Laravel backend referential rules and permanently removes the entry when permitted."}
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-xl border border-amber-900/20 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-amber-50/70 disabled:opacity-50"
          >
            Spare It
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="btn-spell-banish-solid disabled:opacity-60"
          >
            <Flame className="h-3.5 w-3.5" />
            <span>{isSubmitting ? "Casting..." : "Cast Evanesco"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
