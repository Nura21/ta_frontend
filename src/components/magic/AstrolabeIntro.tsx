"use client";

import React, { useEffect, useState } from "react";
import { DigitalBookIcon } from "@/components/brand/DigitalBookLogo";

interface AstrolabeIntroProps {
  active: boolean;
  onComplete?: () => void;
  durationMs?: number;
}

export function AstrolabeIntro({
  active,
  onComplete,
  durationMs = 1450,
}: AstrolabeIntroProps) {
  const [gatesOpen, setGatesOpen] = useState(false);

  useEffect(() => {
    if (!active) {
      return;
    }

    const openTimer = window.setTimeout(
      () => setGatesOpen(true),
      Math.round(durationMs * 0.56)
    );
    const doneTimer = window.setTimeout(() => {
      onComplete?.();
    }, durationMs);

    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(doneTimer);
    };
  }, [active, durationMs, onComplete]);

  const showGatesOpen = active && gatesOpen;

  return (
    <div
      className="flex flex-col items-center justify-center select-none"
      aria-live="polite"
    >
      {/* 128x128px Arcane Astrolabe Wrapper */}
      <div
        className={`relative flex items-center justify-center transition-all duration-700 ease-out ${
          active ? "h-32 w-32 scale-100" : "h-[84px] w-[84px] scale-95"
        }`}
      >
        {/* Ambient Golden / Arcane Sky Halo */}
        <div
          className={`pointer-events-none absolute inset-0 rounded-full transition-all duration-700 ${
            showGatesOpen || !active
              ? "bg-[radial-gradient(circle,rgba(56,189,248,0.28)_0%,rgba(245,158,11,0.14)_48%,transparent_72%)] scale-110"
              : "bg-[radial-gradient(circle,rgba(37,99,235,0.26)_0%,rgba(245,158,11,0.1)_52%,transparent_72%)] scale-100"
          }`}
        />

        {/* Rotating Astrolabe SVG (128x128px) */}
        <svg
          width="128"
          height="128"
          viewBox="0 0 128 128"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`pointer-events-none absolute inset-0 h-full w-full transition-opacity duration-500 ${
            active ? "opacity-100" : "opacity-65"
          }`}
          aria-hidden="true"
        >
          {/* Outer Dashed Rune Ring — 18s CW */}
          <g
            className="animate-astrolabe-cw"
            style={{ transformOrigin: "64px 64px", transformBox: "view-box" }}
          >
            <circle
              cx="64"
              cy="64"
              r="58"
              stroke="#38BDF8"
              strokeOpacity="0.65"
              strokeWidth="1.2"
              strokeDasharray="4 5"
            />
            <circle
              cx="64"
              cy="64"
              r="52"
              stroke="#F59E0B"
              strokeOpacity="0.45"
              strokeWidth="0.9"
            />
            {/* 4 Cardinal 4-Point Stars */}
            <path
              d="M64 1.5L65.4 5.2L69.1 6.6L65.4 8L64 11.7L62.6 8L58.9 6.6L62.6 5.2Z"
              fill="#FDE68A"
            />
            <path
              d="M64 116.3L65.4 120L69.1 121.4L65.4 122.8L64 126.5L62.6 122.8L58.9 121.4L62.6 120Z"
              fill="#38BDF8"
            />
            <path
              d="M6.6 58.9L8 62.6L11.7 64L8 65.4L6.6 69.1L5.2 65.4L1.5 64L5.2 62.6Z"
              fill="#38BDF8"
            />
            <path
              d="M121.4 58.9L122.8 62.6L126.5 64L122.8 65.4L121.4 69.1L120 65.4L116.3 64L120 62.6Z"
              fill="#FDE68A"
            />
          </g>

          {/* Inner Diamond / Octagram Geometry — 24s CCW */}
          <g
            className="animate-astrolabe-ccw"
            style={{ transformOrigin: "64px 64px", transformBox: "view-box" }}
          >
            <rect
              x="29"
              y="29"
              width="70"
              height="70"
              rx="2"
              stroke="#F59E0B"
              strokeOpacity="0.48"
              strokeWidth="1"
              transform="rotate(45 64 64)"
            />
            <rect
              x="31"
              y="31"
              width="66"
              height="66"
              rx="2"
              stroke="#38BDF8"
              strokeOpacity="0.38"
              strokeWidth="0.9"
            />
            <circle
              cx="64"
              cy="64"
              r="42"
              stroke="#FDE68A"
              strokeOpacity="0.28"
              strokeWidth="0.8"
              strokeDasharray="2 4"
            />
          </g>
        </svg>

        {/* Two Orbiting Sparks (52px radius) */}
        {active ? (
          <>
            <span
              className="pointer-events-none absolute left-1/2 top-1/2 -ml-1.5 -mt-1.5 h-3 w-3 rounded-full bg-[#38BDF8] shadow-[0_0_12px_3px_rgba(56,189,248,0.85)] animate-orbit-cw"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute left-1/2 top-1/2 -ml-1 -mt-1 h-2.5 w-2.5 rounded-full bg-[#FDE68A] shadow-[0_0_12px_3px_rgba(245,158,11,0.9)] animate-orbit-ccw"
              aria-hidden="true"
            />
          </>
        ) : null}

        {/* Fixed Center 64x64px Digital Book SVG */}
        <div className="relative z-10 flex items-center justify-center rounded-2xl bg-[#090F1E]/70 p-1.5 ring-1 ring-amber-300/25 shadow-[0_0_24px_rgba(37,99,235,0.35)]">
          <DigitalBookIcon size={64} theme="dark" />
        </div>
      </div>

      {/* Brand Wordmark */}
      <h1 className="font-arcane mt-3 text-[30px] font-bold tracking-[0.05em] text-white drop-shadow-[0_2px_12px_rgba(37,99,235,0.45)]">
        Digital Book
      </h1>
      <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-[#FDE68A]/85">
        The Restricted &amp; Open Library
      </p>

      {/* Stage 1 Intro Caption (Zero Linear Progress Bars) */}
      {active ? (
        <div className="mt-5 flex flex-col items-center gap-1 text-center">
          <p
            className={`text-xs font-semibold uppercase tracking-[0.2em] transition-all duration-500 ${
              showGatesOpen ? "text-[#FDE68A]" : "text-[#38BDF8]"
            }`}
          >
            {showGatesOpen
              ? "✦ Lumos · Library Gates Open"
              : "✦ Summoning the Great Library..."}
          </p>
        </div>
      ) : null}
    </div>
  );
}
