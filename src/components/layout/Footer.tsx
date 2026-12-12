import React from "react";
import { Sparkles } from "lucide-react";
import { DigitalBookIcon } from "@/components/brand/DigitalBookLogo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-amber-900/12 bg-[#FFFDF8]/75 px-4 py-3.5 sm:px-6">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 text-xs sm:flex-row">
        <div className="flex items-center gap-2 text-slate-700">
          <DigitalBookIcon size={20} theme="light" />
          <span className="font-arcane font-bold tracking-[0.02em] text-[#0F172A]">
            Digital Book
          </span>
          <span className="text-amber-600" aria-hidden="true">
            ✦
          </span>
          <span className="font-medium text-slate-600">The Great Library</span>
        </div>

        <div className="inline-flex items-center gap-1.5 font-medium text-amber-900/80">
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          <span>Illuminated by Lumos · Guarded by Owl Post</span>
        </div>
      </div>
    </footer>
  );
}
