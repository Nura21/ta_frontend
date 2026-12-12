"use client";

import React, { useMemo, useState } from "react";
import { BookMarked, Compass, Search, Sparkles, X } from "lucide-react";
import {
  ARCANE_LEXICON,
  LEXICON_CATEGORIES,
  type LexiconBadge,
  type LexiconCategory,
} from "@/data/arcaneLexicon";

const BADGE_STYLE: Record<LexiconBadge, string> = {
  Spell: "bg-blue-50 text-[#2563EB] ring-1 ring-blue-200/80",
  Archive: "bg-amber-50 text-amber-800 ring-1 ring-amber-300/70",
  Artifact: "bg-sky-50 text-sky-700 ring-1 ring-sky-200/80",
};

export default function LexiconPage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<
    "All" | LexiconCategory
  >("All");

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return ARCANE_LEXICON.filter((entry) => {
      const matchesCategory =
        activeCategory === "All" || entry.category === activeCategory;
      if (!matchesCategory) return false;
      if (!query) return true;
      return (
        entry.term.toLowerCase().includes(query) ||
        entry.phonetic.toLowerCase().includes(query) ||
        entry.meaning.toLowerCase().includes(query) ||
        entry.uiMapping.toLowerCase().includes(query) ||
        entry.category.toLowerCase().includes(query)
      );
    });
  }, [activeCategory, search]);

  return (
    <div className="space-y-6">
      {/* Enchanted Banner */}
      <section className="arcane-hero rounded-2xl p-6 text-white">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FDE68A]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Spellbook Guide · 18-Term Wizarding Dictionary</span>
            </p>
            <h2 className="font-arcane mt-1 text-xl font-bold tracking-[0.025em] sm:text-2xl">
              The Arcane Lexicon
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-200/90">
              Decode every spell, archive oath, and enchanted artifact woven
              into Digital Book&apos;s interface.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-amber-300/35 bg-amber-400/15 px-3.5 py-1.5 text-xs font-semibold text-[#FDE68A] sm:self-center">
            <BookMarked className="h-3.5 w-3.5" />
            <span>{filteredEntries.length} / 18 Terms</span>
          </span>
        </div>
      </section>

      {/* Accio Search & Category Pills */}
      <section className="magic-card flex flex-col gap-3 p-3.5 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-700/70" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Accio spell, incantation, or meaning..."
            aria-label="Search the Arcane Lexicon"
            className="grimoire-input h-[42px] pl-10 pr-9"
          />
          {search ? (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-amber-100/80 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>

        <div
          role="tablist"
          aria-label="Lexicon category filter"
          className="flex flex-wrap items-center gap-1.5"
        >
          {LEXICON_CATEGORIES.map((category) => {
            const active = activeCategory === category;
            const count =
              category === "All"
                ? ARCANE_LEXICON.length
                : ARCANE_LEXICON.filter((item) => item.category === category)
                    .length;

            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(category)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? "bg-[#2563EB] text-white shadow-[0_6px_14px_-6px_rgba(37,99,235,0.7)]"
                    : "border border-amber-900/12 bg-white text-slate-600 hover:border-amber-500/40 hover:text-[#0F172A]"
                }`}
              >
                <span>{category}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Responsive 3-Column Lexicon Grid */}
      {filteredEntries.length === 0 ? (
        <section className="magic-card p-10 text-center">
          <p className="font-arcane text-base font-bold text-[#0F172A]">
            No Incantations Found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Try casting Accio with another keyword or switching back to All
            categories.
          </p>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredEntries.map((entry, index) => (
            <article
              key={entry.term}
              className="magic-card magic-card-interactive flex flex-col justify-between p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <span className="text-xs font-bold tabular-nums text-amber-700/70">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <h3 className="font-arcane text-base font-bold tracking-[0.02em] text-[#0F172A]">
                      {entry.term}
                    </h3>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      BADGE_STYLE[entry.badge]
                    }`}
                  >
                    {entry.badge}
                  </span>
                </div>

                <p className="mt-1 text-xs italic text-amber-800/85">
                  {entry.phonetic}
                </p>

                <p className="mt-3 text-sm leading-relaxed text-slate-700">
                  {entry.meaning}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-amber-900/10 pt-3 text-[11px]">
                <span className="inline-flex items-center gap-1 font-medium text-slate-500">
                  <Compass className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>UI Location</span>
                </span>
                <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-semibold text-[#0F172A]">
                  {entry.uiMapping}
                </span>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
