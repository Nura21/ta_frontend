"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  Building2,
  Feather,
  Landmark,
  ScrollText,
  X,
} from "lucide-react";
import {
  DigitalBookIcon,
  DigitalBookLogo,
} from "@/components/brand/DigitalBookLogo";
import { useAuth } from "@/context/AuthContext";
import { getBackendMode } from "@/lib/apiClient";
import { ARCANE_LEXICON } from "@/data/arcaneLexicon";

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const { apiOnline, catalogCounts } = useAuth();
  const [isHovered, setIsHovered] = useState(false);
  const leaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
    };
  }, []);

  const handleMouseEnter = () => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
      leaveTimerRef.current = null;
    }
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    if (leaveTimerRef.current !== null) {
      window.clearTimeout(leaveTimerRef.current);
    }
    leaveTimerRef.current = window.setTimeout(() => {
      setIsHovered(false);
    }, 120);
  };

  const collapsed = !isHovered;

  const grandLibraryItems = [
    {
      href: "/dashboard",
      label: "Great Hall",
      icon: Landmark,
      badge: null as number | null,
    },
    {
      href: "/books",
      label: "Spellbooks",
      icon: BookOpen,
      badge: catalogCounts.books,
    },
    {
      href: "/authors",
      label: "Master Authors",
      icon: Feather,
      badge: catalogCounts.authors,
    },
    {
      href: "/publishers",
      label: "Publishing Houses",
      icon: Building2,
      badge: catalogCounts.publishers,
    },
  ];

  const apiOrbTitle = apiOnline
    ? getBackendMode() === "sqlite"
      ? "Connected to Built-in SQLite API"
      : "Connected to Laravel REST API"
    : "API connection unreachable";

  const renderNavLink = (
    href: string,
    label: string,
    Icon: React.ComponentType<{ className?: string }>,
    badge: number | null,
    accentBadge = false
  ) => {
    const isActive = pathname === href || pathname.startsWith(`${href}/`);
    return (
      <Link
        key={href}
        href={href}
        onClick={onCloseMobile}
        aria-label={label}
        className={`group flex items-center overflow-hidden rounded-xl py-2.5 text-sm font-medium whitespace-nowrap transition-all duration-150 ${
          collapsed
            ? "justify-between px-3 lg:justify-center lg:px-0"
            : "justify-between px-3"
        } ${
          isActive
            ? "bg-[#2563EB] text-white shadow-[0_8px_20px_-8px_rgba(37,99,235,0.85)]"
            : "text-slate-300 hover:bg-white/[0.06] hover:text-white"
        }`}
      >
        <span
          className={`flex min-w-0 items-center ${
            collapsed ? "gap-2.5 lg:gap-0" : "gap-2.5"
          }`}
        >
          <Icon
            className={`h-4 w-4 shrink-0 transition-colors ${
              isActive
                ? "text-[#FDE68A]"
                : "text-slate-400 group-hover:text-[#38BDF8]"
            }`}
          />
          <span className={`truncate ${collapsed ? "lg:hidden" : ""}`}>
            {label}
          </span>
        </span>

        {badge !== null ? (
          <span
            className={`inline-flex min-w-[24px] shrink-0 items-center justify-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
              collapsed ? "lg:hidden" : ""
            } ${
              isActive
                ? "bg-white/20 text-white"
                : accentBadge
                ? "bg-amber-400/20 text-[#FDE68A] ring-1 ring-amber-400/30"
                : "bg-white/10 text-slate-300"
            }`}
          >
            {badge}
          </span>
        ) : null}
      </Link>
    );
  };

  return (
    <>
      {/* Mobile / Tablet Drawer Backdrop */}
      {mobileOpen ? (
        <div
          aria-hidden="true"
          onClick={onCloseMobile}
          className="fixed inset-0 z-30 bg-[#090F1E]/65 backdrop-blur-[2px] lg:hidden"
        />
      ) : null}

      <aside
        aria-label="Grand Library navigation"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`fixed inset-y-0 left-0 z-40 flex h-screen shrink-0 flex-col border-r border-amber-400/15 bg-[#090F1E] text-white transition-[transform,width] duration-300 ease-out lg:sticky lg:top-0 lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } w-64 ${collapsed ? "lg:w-[76px]" : "lg:w-64"}`}
      >
        {/* Brand Header */}
        <div
          className={`flex h-16 items-center overflow-hidden border-b border-amber-400/12 ${
            collapsed
              ? "justify-between px-4 lg:justify-center lg:px-2"
              : "justify-between px-4"
          }`}
        >
          <Link
            href="/dashboard"
            onClick={onCloseMobile}
            className="focus:outline-none"
          >
            {collapsed ? (
              <>
                <span className="lg:hidden">
                  <DigitalBookLogo
                    variant="horizontal"
                    theme="dark"
                    size={34}
                    subtitle="Wizarding Library"
                  />
                </span>
                <span className="hidden lg:inline-flex">
                  <DigitalBookIcon size={34} theme="dark" />
                </span>
              </>
            ) : (
              <DigitalBookLogo
                variant="horizontal"
                theme="dark"
                size={34}
                subtitle="Wizarding Library"
              />
            )}
          </Link>

          {/* Mobile close button */}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar navigation"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Sections */}
        <nav className="flex-1 space-y-6 overflow-y-auto overflow-x-hidden px-3 py-5">
          {/* Section 1: Grand Library + Single Breathing Emerald API Orb */}
          <div>
            <div
              className={`mb-2.5 flex items-center gap-2 whitespace-nowrap ${
                collapsed ? "px-3 lg:justify-center lg:px-0" : "px-3"
              }`}
            >
              <span
                className={`text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FDE68A]/85 ${
                  collapsed ? "lg:hidden" : ""
                }`}
              >
                Grand Library
              </span>
              <span
                className={`api-orb ${apiOnline ? "" : "api-orb-offline"}`}
                title={apiOrbTitle}
                aria-label={apiOrbTitle}
              />
            </div>

            <div className="space-y-1">
              {grandLibraryItems.map((item) =>
                renderNavLink(item.href, item.label, item.icon, item.badge)
              )}
            </div>
          </div>

          {/* Section 2: Spellbook Guide */}
          <div className="border-t border-amber-400/10 pt-5">
            <div
              className={`mb-2.5 whitespace-nowrap px-3 ${
                collapsed ? "lg:hidden" : ""
              }`}
            >
              <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-300/75">
                Spellbook Guide
              </span>
            </div>
            <div className="space-y-1">
              {renderNavLink(
                "/lexicon",
                "Arcane Lexicon",
                ScrollText,
                ARCANE_LEXICON.length,
                true
              )}
            </div>
          </div>
        </nav>
      </aside>
    </>
  );
}
