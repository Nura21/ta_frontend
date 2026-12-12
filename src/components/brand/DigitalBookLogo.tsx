import React from "react";

export type DigitalBookLogoVariant = "icon" | "vertical" | "horizontal";
export type DigitalBookLogoTheme = "dark" | "light";

interface DigitalBookLogoProps {
  variant?: DigitalBookLogoVariant;
  theme?: DigitalBookLogoTheme;
  size?: number;
  className?: string;
  subtitle?: string;
}

export function DigitalBookIcon({
  size = 34,
  theme = "dark",
  className = "",
}: {
  size?: number;
  theme?: DigitalBookLogoTheme;
  className?: string;
}) {
  const coverFill = theme === "dark" ? "#0F172A" : "#0F172A";
  const coverStroke = theme === "dark" ? "#E2E8F0" : "#0F172A";
  const pageFill = theme === "dark" ? "#F8FAFC" : "#FFFFFF";
  const pageStroke = theme === "dark" ? "#CBD5E1" : "#1E293B";
  const lowerCoverFill = theme === "dark" ? "#1E293B" : "#1E293B";
  const sparkleFill = theme === "dark" ? "#FDE68A" : "#FFFFFF";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Floating Pixel #1 (Digital Blue) & #2 (Arcane Sky) */}
      <rect
        x="48"
        y="9"
        width="5.5"
        height="5.5"
        rx="1.2"
        fill="#2563EB"
      />
      <rect
        x="55"
        y="15"
        width="4"
        height="4"
        rx="1"
        fill="#38BDF8"
      />

      {/* Bottom Book Layer */}
      <path
        d="M11 41.5L32 52.5L53 41.5V46.5L32 57.5L11 46.5V41.5Z"
        fill={lowerCoverFill}
        stroke={coverStroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 39.2L32 49L50.5 39.2V42.4L32 52.2L13.5 42.4V39.2Z"
        fill={pageFill}
        stroke={pageStroke}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Middle Book Layer */}
      <path
        d="M11 32.5L32 43.5L53 32.5V37.2L32 48.2L11 37.2V32.5Z"
        fill="#1E3A8A"
        stroke={coverStroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M13.5 30.2L32 40L50.5 30.2V33.4L32 43.2L13.5 33.4V30.2Z"
        fill={pageFill}
        stroke={pageStroke}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />

      {/* Top Book Layer (Cover + Pages) */}
      <path
        d="M11 24.5L32 35.5L53 24.5V29L32 40L11 29V24.5Z"
        fill={coverFill}
        stroke={coverStroke}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M11 24.5L32 13.5L53 24.5L32 35.5L11 24.5Z"
        fill={coverFill}
        stroke={coverStroke}
        strokeWidth="1.8"
        strokeLinejoin="round"
      />

      {/* Subtle Arcane Blue Trim Along Top Book Spine */}
      <path
        d="M15.5 24.5L32 16L48.5 24.5"
        stroke="#38BDF8"
        strokeOpacity="0.45"
        strokeWidth="1.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* 4-Point Arcane Sparkle Emblem on Top Cover */}
      <path
        d="M32 19.6L33.25 23.15L36.8 24.4L33.25 25.65L32 29.2L30.75 25.65L27.2 24.4L30.75 23.15L32 19.6Z"
        fill={sparkleFill}
      />
    </svg>
  );
}

export function DigitalBookLogo({
  variant = "horizontal",
  theme = "dark",
  size,
  className = "",
  subtitle,
}: DigitalBookLogoProps) {
  if (variant === "icon") {
    return (
      <DigitalBookIcon
        size={size ?? 34}
        theme={theme}
        className={className}
      />
    );
  }

  const titleColor = theme === "dark" ? "text-white" : "text-[#0F172A]";
  const subtitleColor =
    theme === "dark" ? "text-[#FDE68A]/85" : "text-amber-800/80";

  if (variant === "vertical") {
    return (
      <div
        className={`inline-flex flex-col items-center text-center ${className}`}
      >
        <DigitalBookIcon size={size ?? 64} theme={theme} />
        <span
          className={`font-arcane mt-2 text-3xl font-bold tracking-[0.05em] ${titleColor}`}
        >
          Digital Book
        </span>
        {subtitle ? (
          <span
            className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] ${subtitleColor}`}
          >
            {subtitle}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <DigitalBookIcon size={size ?? 34} theme={theme} />
      <div className="flex flex-col leading-tight">
        <span
          className={`font-arcane text-base font-bold tracking-[0.03em] ${titleColor}`}
        >
          Digital Book
        </span>
        {subtitle ? (
          <span
            className={`text-[11px] font-medium tracking-[0.04em] ${subtitleColor}`}
          >
            {subtitle}
          </span>
        ) : null}
      </div>
    </div>
  );
}
