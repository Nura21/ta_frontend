"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ChevronDown, LogOut, Menu, Sparkles } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { OWL_SIZE_OPTIONS, useOwl } from "@/context/OwlContext";

interface NavbarProps {
  onOpenMobileMenu: () => void;
}

const ROUTE_TITLES: Array<{ match: string; title: string }> = [
  { match: "/dashboard", title: "The Great Hall" },
  { match: "/books", title: "The Enchanted Bookshelf" },
  { match: "/authors", title: "Hall of Master Authors" },
  { match: "/publishers", title: "Wizarding Publishing Houses" },
  { match: "/lexicon", title: "The Arcane Lexicon" },
];

function getInitials(name?: string | null): string {
  if (!name) return "HL";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Navbar({ onOpenMobileMenu }: NavbarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const { enabled: owlEnabled, sizePx, toggleEnabled, setSizePx } = useOwl();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const pageTitle =
    ROUTE_TITLES.find((item) => pathname.startsWith(item.match))?.title ??
    "The Great Hall";

  useEffect(() => {
    if (!dropdownOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setDropdownOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDropdownOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  const handleLogout = async () => {
    setDropdownOpen(false);
    await logout();
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-amber-900/15 bg-[#FFFDF8]/92 px-4 backdrop-blur-md sm:px-6">
      {/* Left: Mobile Hamburger + Sparkle Crest + Cinzel Page Title */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-900/15 bg-white text-[#0F172A] transition-colors hover:bg-amber-50 lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <span
          aria-hidden="true"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#0F172A] to-[#2563EB] text-[#FDE68A] shadow-sm"
        >
          <Sparkles className="h-3.5 w-3.5" />
        </span>

        <h1 className="font-arcane truncate text-lg font-bold tracking-[0.025em] text-[#0F172A]">
          {pageTitle}
        </h1>
      </div>

      {/* Right: Head Librarian Profile Dropdown */}
      <div ref={dropdownRef} className="relative">
        <button
          type="button"
          onClick={() => setDropdownOpen((prev) => !prev)}
          aria-expanded={dropdownOpen}
          aria-haspopup="menu"
          className={`flex items-center gap-2.5 rounded-xl border bg-white/90 px-2.5 py-1.5 text-left transition-all ${
            dropdownOpen
              ? "border-[#2563EB]/45 ring-2 ring-[#2563EB]/15"
              : "border-amber-900/15 hover:border-amber-500/40 hover:bg-amber-50/40"
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0F172A] text-xs font-bold text-[#FDE68A]">
            {getInitials(user?.name)}
          </span>
          <span className="hidden flex-col leading-tight sm:flex">
            <span className="max-w-[130px] truncate text-xs font-semibold text-[#0F172A]">
              {user?.name || "Librarian"}
            </span>
            <span className="text-[11px] font-medium text-amber-800/80">
              Head Librarian
            </span>
          </span>
          <ChevronDown
            className={`h-3.5 w-3.5 text-slate-500 transition-transform duration-200 ${
              dropdownOpen ? "rotate-180 text-[#2563EB]" : ""
            }`}
          />
        </button>

        {dropdownOpen ? (
          <div
            role="menu"
            className="animate-modal-card absolute right-0 z-50 mt-2.5 w-[268px] overflow-hidden rounded-2xl border border-amber-900/18 bg-[#FFFDF8] p-3.5 shadow-[0_20px_48px_-14px_rgba(9,15,30,0.34)]"
          >
            {/* Profile Identity Header */}
            <div className="flex items-center gap-2.5 pb-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-xs font-bold text-[#FDE68A] shadow-sm">
                {getInitials(user?.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold leading-tight text-[#0F172A]">
                  {user?.name || "Librarian"}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {user?.email || ""}
                </p>
              </div>
            </div>

            {/* Owl Companion Control Panel */}
            <div className="space-y-3 rounded-xl border border-amber-900/12 bg-[#F7F5EE]/90 p-3">
              {/* Toggle Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                    <Sparkles className="h-3.5 w-3.5" />
                  </span>
                  <div className="leading-tight">
                    <p className="text-xs font-semibold text-[#0F172A]">
                      Owl Familiar
                    </p>
                    <p className="text-[10px] font-medium text-slate-500">
                      {owlEnabled ? "Gliding in library" : "Resting in owlery"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={owlEnabled}
                  aria-label="Toggle Owl Familiar"
                  onClick={toggleEnabled}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 ${
                    owlEnabled ? "bg-[#2563EB]" : "bg-slate-300"
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                      owlEnabled ? "translate-x-[18px]" : "translate-x-[3px]"
                    }`}
                  />
                </button>
              </div>

              {/* Segmented Scale Selector */}
              <div
                className={`border-t border-amber-900/10 pt-2.5 transition-opacity duration-200 ${
                  owlEnabled ? "opacity-100" : "pointer-events-none opacity-45"
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-600">
                    Owl &amp; Branch Scale
                  </span>
                  <span className="text-[11px] font-semibold tabular-nums text-[#2563EB]">
                    {sizePx}px
                  </span>
                </div>

                <div
                  role="group"
                  aria-label="Owl and branch size"
                  className="grid grid-cols-4 gap-1 rounded-lg border border-amber-900/12 bg-white p-0.5"
                >
                  {OWL_SIZE_OPTIONS.map((opt) => {
                    const selected = sizePx === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={!owlEnabled}
                        onClick={() => setSizePx(opt)}
                        aria-pressed={selected}
                        className={`rounded-md py-1 text-[11px] font-semibold tabular-nums transition-all ${
                          selected
                            ? "bg-[#2563EB] text-white shadow-sm"
                            : "text-slate-600 hover:bg-amber-50 hover:text-[#0F172A]"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Logout Action: Mischief Managed (Nox) */}
            <div className="mt-3 border-t border-amber-900/10 pt-2.5">
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-[#9F1239] transition-colors hover:bg-rose-50 hover:text-rose-800"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Mischief Managed (Nox)</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </header>
  );
}
