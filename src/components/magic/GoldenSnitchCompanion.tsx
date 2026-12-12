"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useOwl } from "@/context/OwlContext";

interface Point {
  x: number;
  y: number;
}

const MIN_REST_MS = 950;
const MAX_REST_MS = 2100;
const SPARK_INTERVAL_MS = 38;
const EVADE_COOLDOWN_MS = 180;
const SNITCH_SPARK_COLORS = [
  "#FFFBEB",
  "#FDE68A",
  "#F59E0B",
  "#38BDF8",
  "#FFFFFF",
];

function easeOutQuint(t: number): number {
  return 1 - Math.pow(1 - t, 5);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function pickRandomViewportPoint(
  vw: number,
  vh: number,
  boxW: number,
  boxH: number,
  prev?: Point,
  avoidCursor?: Point
): Point {
  const padX = 24;
  const padTop = 74;
  const padBottom = 56;
  const maxX = Math.max(padX + 10, vw - boxW - padX);
  const maxY = Math.max(padTop + 20, vh - boxH - padBottom);

  let best: Point = {
    x: Math.round(vw * 0.72),
    y: Math.round(Math.min(maxY, 150)),
  };
  let bestScore = -Infinity;

  const attempts = avoidCursor ? 16 : 10;
  for (let attempt = 0; attempt < attempts; attempt += 1) {
    const candidate: Point = {
      x: Math.round(padX + Math.random() * (maxX - padX)),
      y: Math.round(padTop + Math.random() * (maxY - padTop)),
    };

    const candCenterX = candidate.x + boxW * 0.5;
    const candCenterY = candidate.y + boxH * 0.5;

    if (avoidCursor) {
      const distFromCursor = Math.hypot(
        candCenterX - avoidCursor.x,
        candCenterY - avoidCursor.y
      );
      const distFromPrev = prev
        ? Math.hypot(candidate.x - prev.x, candidate.y - prev.y)
        : 0;
      // Strongly prefer escaping far away from the chasing cursor
      const score = distFromCursor * 1.6 + distFromPrev * 0.4;
      if (score > bestScore) {
        bestScore = score;
        best = candidate;
      }
    } else {
      best = candidate;
      if (!prev) break;
      const dist = Math.hypot(candidate.x - prev.x, candidate.y - prev.y);
      if (dist >= Math.min(260, Math.max(140, vw * 0.25))) {
        break;
      }
    }
  }

  return best;
}

export function GoldenSnitchCompanion() {
  const { enabled, sizePx } = useOwl();

  const [mounted, setMounted] = useState(false);
  const [isDarting, setIsDarting] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  const effectiveSize = isCompactViewport ? Math.min(sizePx, 72) : sizePx;
  const boxW = Math.round(effectiveSize * 1.15);
  const boxH = Math.round(boxW * 0.52);

  const snitchNodeRef = useRef<HTMLButtonElement | null>(null);
  const sparkLayerRef = useRef<HTMLDivElement | null>(null);
  const currentPosRef = useRef<Point>({ x: 320, y: 140 });
  const isDartingRef = useRef(false);
  const lastEvadeAtRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const restTimerRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);
  const boxRef = useRef({ w: boxW, h: boxH });
  const dartRef = useRef<(burst?: boolean, avoidCursor?: Point) => void>(
    () => {}
  );

  useEffect(() => {
    boxRef.current = { w: boxW, h: boxH };
  }, [boxW, boxH]);

  const applyTransform = useCallback(
    (x: number, y: number, bankDeg: number, scale = 1) => {
      const node = snitchNodeRef.current;
      if (!node) return;
      node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${bankDeg.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
    },
    []
  );

  const attachSnitchNode = useCallback((node: HTMLButtonElement | null) => {
    snitchNodeRef.current = node;
    if (node) {
      const pos = currentPosRef.current;
      node.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
    }
  }, []);

  const spawnSpark = useCallback(
    (x: number, y: number, spread = 24, upward = false) => {
      const layer = sparkLayerRef.current;
      if (!layer || reducedMotionRef.current) return;

      const spark = document.createElement("span");
      const size = 2.5 + Math.random() * 4;
      const dx = (Math.random() - 0.5) * spread * 2;
      const dy = upward
        ? (Math.random() - 0.5) * spread * 1.8
        : 8 + Math.random() * 20;
      const color =
        SNITCH_SPARK_COLORS[
          Math.floor(Math.random() * SNITCH_SPARK_COLORS.length)
        ];

      spark.style.position = "fixed";
      spark.style.left = `${x}px`;
      spark.style.top = `${y}px`;
      spark.style.width = `${size.toFixed(1)}px`;
      spark.style.height = `${size.toFixed(1)}px`;
      spark.style.borderRadius = "9999px";
      spark.style.backgroundColor = color;
      spark.style.boxShadow = `0 0 ${Math.round(size * 2.4)}px ${color}`;
      spark.style.pointerEvents = "none";
      spark.style.setProperty("--owl-dx", `${dx.toFixed(1)}px`);
      spark.style.setProperty("--owl-dy", `${dy.toFixed(1)}px`);
      spark.style.animation = "owlStardustDrift 680ms ease-out forwards";

      layer.appendChild(spark);
      window.setTimeout(() => {
        spark.remove();
      }, 700);
    },
    []
  );

  const dartToNewSpot = useCallback(
    (withBurst = false, avoidCursor?: Point) => {
      if (!enabled) return;
      if (typeof window === "undefined") return;

      // Allow immediate mid-flight dodge when evading cursor, otherwise wait for current dart
      if (isDartingRef.current && !avoidCursor) return;

      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (restTimerRef.current !== null) {
        window.clearTimeout(restTimerRef.current);
        restTimerRef.current = null;
      }

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const { w, h } = boxRef.current;
      const start = { ...currentPosRef.current };
      const end = pickRandomViewportPoint(vw, vh, w, h, start, avoidCursor);

      if (withBurst && !reducedMotionRef.current) {
        const sparkCount = avoidCursor ? 8 : 12;
        for (let i = 0; i < sparkCount; i += 1) {
          spawnSpark(start.x + w * 0.5, start.y + h * 0.5, 42, true);
        }
      }

      if (reducedMotionRef.current) {
        currentPosRef.current = end;
        applyTransform(end.x, end.y, 0, 1);
        return;
      }

      // Curve away from the cursor so the Snitch never arcs through it
      const midX = (start.x + end.x) / 2;
      const midY = (start.y + end.y) / 2;
      let ctrlOffsetX = (Math.random() - 0.5) * 280;
      let ctrlOffsetY = (Math.random() - 0.5) * 240;

      if (avoidCursor) {
        const awayX = start.x + w * 0.5 - avoidCursor.x;
        const awayY = start.y + h * 0.5 - avoidCursor.y;
        ctrlOffsetX = awayX >= 0 ? Math.abs(ctrlOffsetX) : -Math.abs(ctrlOffsetX);
        ctrlOffsetY = awayY >= 0 ? Math.abs(ctrlOffsetY) : -Math.abs(ctrlOffsetY);
      }

      const control: Point = {
        x: Math.max(20, Math.min(vw - w - 20, midX + ctrlOffsetX)),
        y: Math.max(64, Math.min(vh - h - 48, midY + ctrlOffsetY)),
      };

      const isEvading = Boolean(avoidCursor) || withBurst;
      const durationMs = isEvading
        ? 260 + Math.random() * 140
        : 520 + Math.random() * 240;

      isDartingRef.current = true;
      setIsDarting(true);

      const startTime = performance.now();
      let lastSparkAt = startTime;

      const step = (now: number) => {
        const rawT = Math.min(1, (now - startTime) / durationMs);
        const u = isEvading ? easeOutQuint(rawT) : easeInOutCubic(rawT);
        const inv = 1 - u;

        const x =
          inv * inv * start.x + 2 * inv * u * control.x + u * u * end.x;
        const y =
          inv * inv * start.y + 2 * inv * u * control.y + u * u * end.y;

        // Instantaneous tangent banking (-28deg to +28deg)
        const dx =
          2 * inv * (control.x - start.x) + 2 * u * (end.x - control.x);
        const dy =
          2 * inv * (control.y - start.y) + 2 * u * (end.y - control.y);

        const rawAngle =
          (Math.atan2(dy, Math.abs(dx) + 0.001) * 180) / Math.PI;
        let bankDeg = Math.max(-28, Math.min(28, rawAngle * 0.68));
        if (dx < 0) bankDeg = -bankDeg;

        if (rawT > 0.78) {
          bankDeg *= Math.max(0, 1 - (rawT - 0.78) / 0.22);
        }

        const depthScale = 1 + Math.sin(rawT * Math.PI) * 0.09;

        currentPosRef.current = { x, y };
        applyTransform(x, y, bankDeg, depthScale);

        if (now - lastSparkAt >= SPARK_INTERVAL_MS && rawT < 0.94) {
          lastSparkAt = now;
          spawnSpark(x + w * 0.5, y + h * 0.52, 16, false);
        }

        if (rawT < 1) {
          rafRef.current = window.requestAnimationFrame(step);
        } else {
          isDartingRef.current = false;
          currentPosRef.current = end;
          setIsDarting(false);
          applyTransform(end.x, end.y, 0, 1);

          const restDuration =
            MIN_REST_MS + Math.random() * (MAX_REST_MS - MIN_REST_MS);
          restTimerRef.current = window.setTimeout(() => {
            dartRef.current(false);
          }, restDuration);
        }
      };

      rafRef.current = window.requestAnimationFrame(step);
    },
    [applyTransform, enabled, spawnSpark]
  );

  useEffect(() => {
    dartRef.current = dartToNewSpot;
  }, [dartToNewSpot]);

  useEffect(() => {
    if (!enabled) {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (restTimerRef.current !== null)
        window.clearTimeout(restTimerRef.current);
      isDartingRef.current = false;
      return;
    }

    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const initFrame = window.requestAnimationFrame(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setIsCompactViewport(vw < 640);
      const initial = pickRandomViewportPoint(
        vw,
        vh,
        boxRef.current.w,
        boxRef.current.h
      );
      currentPosRef.current = initial;
      setIsDarting(false);
      setMounted(true);
      applyTransform(initial.x, initial.y, 0, 1);
    });

    // Proximity radar: whenever the cursor moves close to the Snitch, it instantly flees!
    const handleMouseMove = (event: MouseEvent) => {
      if (reducedMotionRef.current) return;
      const now = performance.now();
      if (now - lastEvadeAtRef.current < EVADE_COOLDOWN_MS) return;

      const { w, h } = boxRef.current;
      const centerX = currentPosRef.current.x + w * 0.5;
      const centerY = currentPosRef.current.y + h * 0.5;
      const distance = Math.hypot(
        event.clientX - centerX,
        event.clientY - centerY
      );
      const evadeRadius = Math.max(96, w * 0.95);

      if (distance < evadeRadius) {
        lastEvadeAtRef.current = now;
        dartRef.current(true, { x: event.clientX, y: event.clientY });
      }
    };

    const handleResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setIsCompactViewport(vw < 640);
      if (isDartingRef.current) return;
      const { w, h } = boxRef.current;
      const clampedX = Math.min(
        Math.max(currentPosRef.current.x, 24),
        Math.max(24, vw - w - 24)
      );
      const clampedY = Math.min(
        Math.max(currentPosRef.current.y, 74),
        Math.max(74, vh - h - 56)
      );
      currentPosRef.current = { x: clampedX, y: clampedY };
      applyTransform(clampedX, clampedY, 0, 1);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("resize", handleResize);

    const firstDart = 650 + Math.random() * 550;
    restTimerRef.current = window.setTimeout(() => {
      dartRef.current(false);
    }, firstDart);

    return () => {
      window.cancelAnimationFrame(initFrame);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("resize", handleResize);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (restTimerRef.current !== null)
        window.clearTimeout(restTimerRef.current);
      isDartingRef.current = false;
    };
  }, [enabled, applyTransform]);

  // Keep inside viewport when user adjusts scale while hovering
  useEffect(() => {
    if (!enabled || !mounted || isDartingRef.current) return;
    const frame = window.requestAnimationFrame(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const clampedX = Math.min(
        Math.max(currentPosRef.current.x, 24),
        Math.max(24, vw - boxW - 24)
      );
      const clampedY = Math.min(
        Math.max(currentPosRef.current.y, 74),
        Math.max(74, vh - boxH - 56)
      );
      currentPosRef.current = { x: clampedX, y: clampedY };
      applyTransform(clampedX, clampedY, 0, 1);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [enabled, mounted, sizePx, boxW, boxH, applyTransform]);

  if (!enabled || !mounted) {
    return null;
  }

  return (
    <>
      {/* Golden Stardust Flight Trail Layer */}
      <div
        ref={sparkLayerRef}
        className="pointer-events-none fixed inset-0 z-[37] overflow-hidden"
        aria-hidden="true"
      />

      {/* Free-Flying Uncatchable Golden Snitch */}
      <button
        id="golden-snitch"
        ref={attachSnitchNode}
        type="button"
        onMouseEnter={(e) => {
          lastEvadeAtRef.current = performance.now();
          dartToNewSpot(true, { x: e.clientX, y: e.clientY });
        }}
        onPointerDown={(e) => {
          lastEvadeAtRef.current = performance.now();
          dartToNewSpot(true, { x: e.clientX, y: e.clientY });
        }}
        onClick={(e) => {
          lastEvadeAtRef.current = performance.now();
          dartToNewSpot(true, { x: e.clientX, y: e.clientY });
        }}
        title="Try to catch the Golden Snitch!"
        aria-label="Golden Snitch — flees whenever your cursor approaches"
        style={{
          width: `${boxW}px`,
          height: `${boxH}px`,
          willChange: "transform",
        }}
        className="fixed left-0 top-0 z-[38] flex items-center justify-center rounded-full border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80"
      >
        <svg
          width={boxW}
          height={boxH}
          viewBox="0 0 136 70"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`overflow-visible drop-shadow-[0_6px_14px_rgba(245,158,11,0.42)] ${
            isDarting ? "" : "animate-snitch-hover"
          }`}
        >
          <defs>
            <radialGradient id="freeSnitchOrb" cx="36%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FFFDF5" />
              <stop offset="28%" stopColor="#FDE68A" />
              <stop offset="68%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#92400E" />
            </radialGradient>
            <linearGradient
              id="freeSnitchWing"
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="52%" stopColor="#FEF3C7" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0.9" />
            </linearGradient>
            <radialGradient id="freeSnitchAura" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.55" />
              <stop offset="65%" stopColor="#F59E0B" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft Golden Halo */}
          <circle cx="68" cy="40" r="24" fill="url(#freeSnitchAura)" />

          {/* Left Filigree Wing (zippy wingbeat, blur-fast while darting) */}
          <g
            className="animate-snitch-wing-left"
            style={{ animationDuration: isDarting ? "0.09s" : "0.2s" }}
          >
            <path
              d="M54 38 C42 20, 22 8, 5 12 C12 21, 16 25, 11 29 C20 31, 24 35, 21 39 C32 39, 43 40, 53 41 Z"
              fill="url(#freeSnitchWing)"
              stroke="#B45309"
              strokeOpacity="0.6"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            <path
              d="M50 38 C38 26, 24 19, 12 18 M49 40 C37 33, 26 31, 18 32"
              stroke="#92400E"
              strokeOpacity="0.48"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          </g>

          {/* Right Filigree Wing */}
          <g
            className="animate-snitch-wing-right"
            style={{ animationDuration: isDarting ? "0.09s" : "0.2s" }}
          >
            <path
              d="M82 38 C94 20, 114 8, 131 12 C124 21, 120 25, 125 29 C116 31, 112 35, 115 39 C104 39, 93 40, 83 41 Z"
              fill="url(#freeSnitchWing)"
              stroke="#B45309"
              strokeOpacity="0.6"
              strokeWidth="1.15"
              strokeLinejoin="round"
            />
            <path
              d="M86 38 C98 26, 112 19, 124 18 M87 40 C99 33, 110 31, 118 32"
              stroke="#92400E"
              strokeOpacity="0.48"
              strokeWidth="0.9"
              strokeLinecap="round"
            />
          </g>

          {/* Gleaming Golden Snitch Sphere */}
          <circle
            cx="68"
            cy="40"
            r="14.5"
            fill="url(#freeSnitchOrb)"
            stroke="#B45309"
            strokeWidth="1.25"
          />
          {/* Iconic Etched Golden Seams */}
          <path
            d="M55.5 36 C61 32, 75 32, 80.5 36 M55.5 44 C61 48, 75 48, 80.5 44 M68 25.8 C64 33, 64 47, 68 54.2"
            stroke="#92400E"
            strokeOpacity="0.52"
            strokeWidth="1.05"
            strokeLinecap="round"
          />
          {/* Specular Glint */}
          <ellipse
            cx="63.5"
            cy="34"
            rx="3.6"
            ry="2.1"
            transform="rotate(-24 63.5 34)"
            fill="#FFFFFF"
            fillOpacity="0.78"
          />
        </svg>
      </button>
    </>
  );
}
