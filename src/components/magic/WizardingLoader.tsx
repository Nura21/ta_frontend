"use client";

import React from "react";

export type WizardingLoaderVariant = "time-turner" | "footprints" | "snitch";

interface WizardingLoaderProps {
  variant?: WizardingLoaderVariant;
  label?: string;
  compact?: boolean;
}

function TimeTurnerSvg() {
  return (
    <svg
      width="92"
      height="92"
      viewBox="0 0 92 92"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="overflow-visible drop-shadow-[0_4px_12px_rgba(217,119,6,0.22)]"
    >
      <defs>
        <linearGradient id="ttGoldOuter" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id="ttGoldInner" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="55%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <radialGradient id="ttGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.42" />
          <stop offset="70%" stopColor="#F59E0B" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Soft Golden Halo */}
      <circle cx="46" cy="46" r="36" fill="url(#ttGlow)" />

      {/* Outer Engraved Gyroscopic Gold Ring */}
      <g
        className="animate-timeturner-outer"
        style={{ transformOrigin: "46px 46px", transformBox: "view-box" }}
      >
        <circle
          cx="46"
          cy="46"
          r="35"
          stroke="url(#ttGoldOuter)"
          strokeWidth="2.8"
        />
        <circle
          cx="46"
          cy="46"
          r="31.5"
          stroke="#F59E0B"
          strokeOpacity="0.45"
          strokeWidth="0.9"
          strokeDasharray="3 4"
        />
        {/* Cardinal Golden Studs & Arcane Spark */}
        <circle cx="46" cy="11" r="2.7" fill="#FDE68A" stroke="#B45309" strokeWidth="0.7" />
        <circle cx="46" cy="81" r="2.7" fill="#38BDF8" stroke="#1E3A8A" strokeWidth="0.7" />
        <circle cx="11" cy="46" r="2.2" fill="#F59E0B" />
        <circle cx="81" cy="46" r="2.2" fill="#F59E0B" />
      </g>

      {/* 3D Tilted Spinning Gyro Ring #1 */}
      <g
        className="animate-timeturner-inner"
        style={{ transformOrigin: "46px 46px", transformBox: "view-box" }}
      >
        <ellipse
          cx="46"
          cy="46"
          rx="27"
          ry="16"
          stroke="url(#ttGoldInner)"
          strokeWidth="2"
          transform="rotate(-18 46 46)"
        />
        <circle
          cx="46"
          cy="46"
          r="23"
          stroke="#D97706"
          strokeOpacity="0.75"
          strokeWidth="1.6"
        />
      </g>

      {/* Center Miniature Golden Hourglass */}
      <g>
        {/* Top & Bottom Gold Caps */}
        <path
          d="M38 29 H54 M38 63 H54"
          stroke="#92400E"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M39 30.5 H53 M39 61.5 H53"
          stroke="#FDE68A"
          strokeWidth="0.9"
          strokeLinecap="round"
        />

        {/* Hourglass Glass Bulbs */}
        <path
          d="M40 31 C40 39, 45 43, 46 46 C47 43, 52 39, 52 31 Z"
          fill="#FFFDF8"
          stroke="#B45309"
          strokeWidth="1.35"
        />
        <path
          d="M40 61 C40 53, 45 49, 46 46 C47 49, 52 53, 52 61 Z"
          fill="#FFFDF8"
          stroke="#B45309"
          strokeWidth="1.35"
        />

        {/* Upper Golden Sand */}
        <path d="M42.2 35.5 H49.8 L46 43.2 Z" fill="#F59E0B" />
        {/* Lower Accumulated Golden Sand */}
        <path d="M41.8 59.5 L46 53 L50.2 59.5 Z" fill="#D97706" />

        {/* Falling Shimmering Sand Stream */}
        <line
          x1="46"
          y1="45"
          x2="46"
          y2="54.5"
          stroke="#F59E0B"
          strokeWidth="1.7"
          strokeDasharray="2 2"
          className="animate-timeturner-sand"
        />
      </g>
    </svg>
  );
}

function MarauderFootprintsSvg() {
  const steps = [
    { x: 18, y: 38, rot: -12, delay: "0s" },
    { x: 40, y: 24, rot: -6, delay: "0.35s" },
    { x: 64, y: 38, rot: 4, delay: "0.7s" },
    { x: 88, y: 24, rot: 8, delay: "1.05s" },
    { x: 112, y: 36, rot: -4, delay: "1.4s" },
    { x: 136, y: 22, rot: -10, delay: "1.75s" },
  ];

  return (
    <svg
      width="164"
      height="58"
      viewBox="0 0 164 58"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M10 34 Q 44 18, 82 31 T 154 24"
        stroke="#B45309"
        strokeOpacity="0.22"
        strokeWidth="1.2"
        strokeDasharray="3 5"
      />
      {steps.map((step, i) => (
        <g
          key={i}
          transform={`translate(${step.x}, ${step.y}) rotate(${step.rot})`}
        >
          <g
            className="animate-marauder-step"
            style={{ animationDelay: step.delay }}
          >
            <ellipse cx="4" cy="0" rx="5.2" ry="2.7" fill="#1E293B" />
            <ellipse cx="-4.2" cy="0.3" rx="2.7" ry="2.2" fill="#0F172A" />
          </g>
        </g>
      ))}
    </svg>
  );
}

export function WizardingLoader({
  variant = "time-turner",
  label = "Turning back the chronicles...",
  compact = false,
}: WizardingLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center text-center select-none ${
        compact ? "py-4" : "py-8"
      }`}
    >
      <div className={compact ? "scale-90" : "scale-100"}>
        {variant === "footprints" ? (
          <MarauderFootprintsSvg />
        ) : (
          <TimeTurnerSvg />
        )}
      </div>

      {label ? (
        <p className="font-arcane mt-2.5 text-xs font-semibold tracking-[0.08em] text-amber-900/85">
          ✦ {label}
        </p>
      ) : null}
    </div>
  );
}
