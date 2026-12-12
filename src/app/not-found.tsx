import React from "react";
import Link from "next/link";
import { Compass, Sparkles } from "lucide-react";
import { DigitalBookIcon } from "@/components/brand/DigitalBookLogo";

export default function NotFoundPage() {
  return (
    <main className="auth-backdrop flex min-h-screen flex-col items-center justify-center p-4">
      <div className="mb-5 flex flex-col items-center">
        <DigitalBookIcon size={56} theme="dark" />
      </div>

      <section className="grimoire-card animate-fade-slide-up w-full max-w-md p-7 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-900">
          <Sparkles className="h-3 w-3 text-amber-600" />
          <span>Archive Error 404</span>
        </span>

        <h1 className="font-arcane mt-4 text-2xl font-bold text-[#0F172A]">
          Scroll Not Found
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          The chamber or spellbook page you requested does not exist in the
          Great Library archives.
        </p>

        <div className="mt-6 flex items-center justify-center">
          <Link href="/dashboard" className="btn-spell-add">
            <Compass className="h-4 w-4 text-[#FDE68A]" />
            <span>Back to The Great Hall</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
