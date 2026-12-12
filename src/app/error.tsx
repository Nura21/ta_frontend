"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { RotateCcw, ShieldAlert } from "lucide-react";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error("[Digital Book Runtime Error]", error);
  }, [error]);

  return (
    <main className="auth-backdrop flex min-h-screen items-center justify-center p-4">
      <section
        role="alert"
        className="grimoire-card animate-modal-card w-full max-w-md p-6 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700 ring-1 ring-rose-300/70">
          <ShieldAlert className="h-6 w-6" />
        </div>

        <h1 className="font-arcane mt-4 text-xl font-bold text-[#0F172A]">
          An Unexpected Hex Occurred
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-slate-600">
          {error.message ||
            "Something went wrong while rendering this parchment. You may safely cast the spell again."}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={reset}
            className="btn-spell-add"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#FDE68A]" />
            <span>Try Again</span>
          </button>
          <Link
            href="/dashboard"
            className="rounded-xl border border-amber-900/20 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-amber-50"
          >
            Return to Great Hall
          </Link>
        </div>
      </section>
    </main>
  );
}
