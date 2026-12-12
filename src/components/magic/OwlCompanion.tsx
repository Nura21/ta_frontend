"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useOwl } from "@/context/OwlContext";

interface Point {
  x: number;
  y: number;
}

const FLIGHT_DURATION_MS = 2350;
const SPARK_INTERVAL_MS = 150;
const MIN_REST_MS = 5500;
const MAX_REST_MS = 8000;
const SPARK_COLORS = ["#FDE68A", "#38BDF8", "#2563EB", "#FFFFFF", "#F59E0B"];

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function getSidebarRightEdge(viewportWidth: number): number {
  return viewportWidth >= 1024 ? 256 : 0;
}

function pickSafePerch(
  viewportWidth: number,
  viewportHeight: number,
  boxW: number,
  boxH: number,
  prev?: Point
): Point {
  const sidebarEdge = getSidebarRightEdge(viewportWidth);
  const minX = sidebarEdge + 18;
  const maxReach = Math.min(
    sidebarEdge + Math.max(180, Math.round((viewportWidth - sidebarEdge) * 0.28)),
    viewportWidth - boxW - 20
  );
  const safeMaxX = Math.max(minX + 12, maxReach);

  const minY = 84;
  const maxY = Math.max(minY + 40, viewportHeight - boxH - 64);

  let best: Point = { x: minX + 26, y: Math.min(maxY, 150) };
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate: Point = {
      x: Math.round(minX + Math.random() * (safeMaxX - minX)),
      y: Math.round(minY + Math.random() * (maxY - minY)),
    };
    best = candidate;
    if (!prev) break;
    const dist = Math.hypot(candidate.x - prev.x, candidate.y - prev.y);
    if (dist >= 110) break;
  }
  return best;
}

export function OwlCompanion() {
  const { enabled, sizePx } = useOwl();

  const boxW = Math.round(sizePx * 1.45);
  const boxH = Math.round(boxW * (78 / 120));

  const [mounted, setMounted] = useState(false);
  const [viewport, setViewport] = useState({ w: 1280, h: 800 });
  const [isFlying, setIsFlying] = useState(false);
  const [branchVisible, setBranchVisible] = useState(true);
  const [perchPos, setPerchPos] = useState<Point>({ x: 292, y: 148 });
  const [facingRight, setFacingRight] = useState(true);

  const owlNodeRef = useRef<HTMLButtonElement | null>(null);
  const sparkLayerRef = useRef<HTMLDivElement | null>(null);
  const currentPosRef = useRef<Point>({ x: 292, y: 148 });
  const isFlyingRef = useRef(false);
  const rafRef = useRef<number | null>(null);
  const restTimerRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);
  const boxRef = useRef({ w: boxW, h: boxH });
  const flyRef = useRef<() => void>(() => {});

  useEffect(() => {
    boxRef.current = { w: boxW, h: boxH };
  }, [boxW, boxH]);

  const applyTransform = useCallback(
    (x: number, y: number, bankDeg: number, faceRight: boolean) => {
      const node = owlNodeRef.current;
      if (!node) return;
      const flip = faceRight ? 1 : -1;
      node.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${bankDeg.toFixed(2)}deg) scaleX(${flip})`;
    },
    []
  );

  const attachOwlNode = useCallback(
    (node: HTMLButtonElement | null) => {
      owlNodeRef.current = node;
      if (node) {
        const pos = currentPosRef.current;
        node.style.transform = `translate3d(${pos.x.toFixed(1)}px, ${pos.y.toFixed(1)}px, 0)`;
      }
    },
    []
  );

  const spawnStardustSpark = useCallback((x: number, y: number) => {
    const layer = sparkLayerRef.current;
    if (!layer || reducedMotionRef.current) return;

    const spark = document.createElement("span");
    const size = 3 + Math.random() * 4;
    const dx = (Math.random() - 0.5) * 26;
    const dy = 12 + Math.random() * 20;
    const color = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];

    spark.style.position = "fixed";
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    spark.style.width = `${size}px`;
    spark.style.height = `${size}px`;
    spark.style.borderRadius = "9999px";
    spark.style.backgroundColor = color;
    spark.style.boxShadow = `0 0 8px ${color}`;
    spark.style.pointerEvents = "none";
    spark.style.setProperty("--owl-dx", `${dx.toFixed(1)}px`);
    spark.style.setProperty("--owl-dy", `${dy.toFixed(1)}px`);
    spark.style.animation = "owlStardustDrift 760ms ease-out forwards";

    layer.appendChild(spark);
    window.setTimeout(() => {
      spark.remove();
    }, 780);
  }, []);

  const flyToNewPerch = useCallback(() => {
    if (!enabled || isFlyingRef.current) return;
    if (typeof window === "undefined") return;

    if (restTimerRef.current !== null) {
      window.clearTimeout(restTimerRef.current);
      restTimerRef.current = null;
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const { w, h } = boxRef.current;
    const start = { ...currentPosRef.current };
    const end = pickSafePerch(vw, vh, w, h, start);

    // If user prefers reduced motion, relocate smoothly without continuous arc
    if (reducedMotionRef.current) {
      currentPosRef.current = end;
      setPerchPos(end);
      setBranchVisible(true);
      applyTransform(end.x, end.y, 0, true);
      return;
    }

    // Swooping quadratic Bezier control point across open viewport space
    const sidebarEdge = getSidebarRightEdge(vw);
    const arcPullX = Math.min(
      vw - w - 24,
      Math.max(
        sidebarEdge + 140,
        (start.x + end.x) / 2 + 120 + Math.random() * 140
      )
    );
    const arcPullY = Math.max(
      76,
      Math.min(
        vh - h - 72,
        (start.y + end.y) / 2 + (Math.random() > 0.5 ? -110 : 95)
      )
    );
    const control: Point = { x: arcPullX, y: arcPullY };

    isFlyingRef.current = true;
    setIsFlying(true);
    setBranchVisible(false);

    const startTime = performance.now();
    let lastSparkAt = startTime;

    const step = (now: number) => {
      const rawT = Math.min(1, (now - startTime) / FLIGHT_DURATION_MS);
      const u = easeInOutCubic(rawT);
      const inv = 1 - u;

      const x = inv * inv * start.x + 2 * inv * u * control.x + u * u * end.x;
      const y = inv * inv * start.y + 2 * inv * u * control.y + u * u * end.y;

      // Tangent vector B'(u) for realistic banking angle (-18deg to +18deg)
      const dx = 2 * inv * (control.x - start.x) + 2 * u * (end.x - control.x);
      const dy = 2 * inv * (control.y - start.y) + 2 * u * (end.y - control.y);

      const nextFaceRight = dx >= 0;
      const rawAngle = (Math.atan2(dy, Math.abs(dx) + 0.001) * 180) / Math.PI;
      let bankDeg = Math.max(-18, Math.min(18, rawAngle * 0.55));
      if (!nextFaceRight) {
        bankDeg = -bankDeg;
      }

      // Final 20% landing flair smoothly flattens banking to 0deg
      if (rawT > 0.8) {
        const flatten = 1 - (rawT - 0.8) / 0.2;
        bankDeg *= Math.max(0, flatten);
      }

      currentPosRef.current = { x, y };
      applyTransform(x, y, bankDeg, nextFaceRight);

      // Emit stardust sparks every 150ms during glide
      if (now - lastSparkAt >= SPARK_INTERVAL_MS && rawT < 0.94) {
        lastSparkAt = now;
        spawnStardustSpark(x + w * 0.5, y + h * 0.58);
      }

      if (rawT < 1) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        isFlyingRef.current = false;
        currentPosRef.current = end;
        setPerchPos(end);
        setFacingRight(true);
        setIsFlying(false);
        setBranchVisible(true);
        applyTransform(end.x, end.y, 0, true);

        const restDuration =
          MIN_REST_MS + Math.random() * (MAX_REST_MS - MIN_REST_MS);
        restTimerRef.current = window.setTimeout(() => {
          flyRef.current();
        }, restDuration);
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  }, [applyTransform, enabled, spawnStardustSpark]);

  useEffect(() => {
    flyRef.current = flyToNewPerch;
  }, [flyToNewPerch]);

  // Bootstrap initial perch and viewport listeners
  useEffect(() => {
    if (!enabled) {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (restTimerRef.current !== null) window.clearTimeout(restTimerRef.current);
      isFlyingRef.current = false;
      return;
    }

    reducedMotionRef.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const initFrame = window.requestAnimationFrame(() => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setViewport({ w: vw, h: vh });

      const initial = pickSafePerch(
        vw,
        vh,
        boxRef.current.w,
        boxRef.current.h
      );
      currentPosRef.current = initial;
      setPerchPos(initial);
      setBranchVisible(true);
      setIsFlying(false);
      setMounted(true);
    });

    const handleResize = () => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      setViewport({ w: nextW, h: nextH });
      if (!isFlyingRef.current) {
        const clamped = pickSafePerch(
          nextW,
          nextH,
          boxRef.current.w,
          boxRef.current.h
        );
        currentPosRef.current = clamped;
        setPerchPos(clamped);
        applyTransform(clamped.x, clamped.y, 0, true);
      }
    };

    window.addEventListener("resize", handleResize);

    const firstRest =
      MIN_REST_MS + Math.random() * (MAX_REST_MS - MIN_REST_MS);
    restTimerRef.current = window.setTimeout(() => {
      flyRef.current();
    }, firstRest);

    return () => {
      window.cancelAnimationFrame(initFrame);
      window.removeEventListener("resize", handleResize);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      if (restTimerRef.current !== null) window.clearTimeout(restTimerRef.current);
      isFlyingRef.current = false;
    };
  }, [enabled, applyTransform]);

  // Keep DOM transform synced whenever owl mounts or size changes while perched
  useEffect(() => {
    if (!enabled || !mounted || isFlyingRef.current) return;
    const syncFrame = window.requestAnimationFrame(() => {
      const sidebarEdge = getSidebarRightEdge(viewport.w);
      const minX = sidebarEdge + 18;
      const maxX = Math.max(minX + 10, viewport.w - boxW - 20);
      const maxY = Math.max(96, viewport.h - boxH - 64);
      const clampedX = Math.min(Math.max(currentPosRef.current.x, minX), maxX);
      const clampedY = Math.min(Math.max(currentPosRef.current.y, 84), maxY);
      currentPosRef.current = { x: clampedX, y: clampedY };
      setPerchPos({ x: clampedX, y: clampedY });
      applyTransform(clampedX, clampedY, 0, facingRight);
    });
    return () => window.cancelAnimationFrame(syncFrame);
  }, [enabled, mounted, sizePx, boxW, boxH, viewport.w, viewport.h, facingRight, applyTransform]);

  if (!enabled || !mounted) {
    return null;
  }

  // Dark Gnarled Branch Geometry anchored to sidebar right edge (256px desktop / 0px mobile)
  const originX = getSidebarRightEdge(viewport.w);
  const perchCenterX = perchPos.x + boxW * 0.5;
  const perchY = perchPos.y + boxH * 0.81;
  const branchSpan = Math.max(68, perchCenterX - originX + Math.round(boxW * 0.34));
  const scaleFactor = sizePx / 120;
  const baseHalfThick = Math.max(5.5, 11 * scaleFactor);
  const tipHalfThick = Math.max(1.4, 2.4 * scaleFactor);
  const midX = branchSpan * 0.48;
  const perchRelX = Math.max(36, perchCenterX - originX);

  // Tapered gnarled branch path (thick at sidebar root -> curved dip -> slender forked tip)
  const branchFillPath = `
    M 0 ${-baseHalfThick}
    C ${branchSpan * 0.24} ${-baseHalfThick * 0.9}, ${midX} ${-baseHalfThick * 0.35}, ${perchRelX} ${-tipHalfThick * 1.45}
    C ${perchRelX + 18} ${-tipHalfThick * 1.3}, ${branchSpan * 0.88} ${-tipHalfThick * 1.8}, ${branchSpan} ${-tipHalfThick * 0.8}
    L ${branchSpan + 6} ${-tipHalfThick * 0.2}
    L ${branchSpan} ${tipHalfThick * 0.9}
    C ${branchSpan * 0.86} ${tipHalfThick * 1.6}, ${perchRelX + 16} ${tipHalfThick * 1.8}, ${perchRelX} ${tipHalfThick * 1.7}
    C ${midX} ${baseHalfThick * 0.65}, ${branchSpan * 0.22} ${baseHalfThick * 1.12}, 0 ${baseHalfThick * 1.15}
    Z
  `;

  const barkHighlightPath = `
    M 4 ${-baseHalfThick * 0.42}
    C ${branchSpan * 0.25} ${-baseHalfThick * 0.38}, ${midX} ${-baseHalfThick * 0.05}, ${perchRelX + 8} ${-tipHalfThick * 0.45}
    C ${branchSpan * 0.84} ${-tipHalfThick * 0.6}, ${branchSpan * 0.94} ${-tipHalfThick * 0.5}, ${branchSpan - 2} 0
  `;

  const twig1X = branchSpan * 0.36;
  const twig2X = Math.min(branchSpan - 10, perchRelX + 14);
  const twig3X = branchSpan * 0.72;

  return (
    <>
      {/* Stardust Flight Spark Layer */}
      <div
        ref={sparkLayerRef}
        className="pointer-events-none fixed inset-0 z-[36] overflow-hidden"
        aria-hidden="true"
      />

      {/* Full-Viewport Dark Gnarled Sidebar Branch SVG (z-35) */}
      <svg
        id="owl-branch-svg"
        width={viewport.w}
        height={viewport.h}
        viewBox={`0 0 ${viewport.w} ${viewport.h}`}
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="pointer-events-none fixed inset-0 z-[35]"
        aria-hidden="true"
      >
        <g
          transform={`translate(${originX}, ${perchY.toFixed(1)})`}
        >
          <g
            style={{
              transformOrigin: "0px 0px",
              transform: branchVisible ? "scaleX(1)" : "scaleX(0.04)",
              opacity: branchVisible ? 1 : 0,
              transition:
                "transform 540ms cubic-bezier(0.22, 1, 0.36, 1), opacity 320ms ease",
            }}
          >
            {/* Subtle grounding shadow */}
            <path
              d={branchFillPath}
              fill="#090F1E"
              fillOpacity="0.24"
              transform="translate(0, 3.5)"
            />

            {/* Main Dark Gnarled Bark Silhouette */}
            <path
              d={branchFillPath}
              fill="#1E1109"
              stroke="#120904"
              strokeWidth="1"
            />

            {/* Bark Ridge Highlight (#452715) */}
            <path
              d={barkHighlightPath}
              stroke="#452715"
              strokeWidth={Math.max(1.5, 2.8 * scaleFactor)}
              strokeLinecap="round"
            />

            {/* Dark Wood Knot Near Sidebar Root */}
            <ellipse
              cx={Math.max(16, branchSpan * 0.14)}
              cy={1.2}
              rx={Math.max(4, 6.5 * scaleFactor)}
              ry={Math.max(2.2, 3.4 * scaleFactor)}
              fill="#120904"
              stroke="#452715"
              strokeWidth="0.9"
            />

            {/* Forked Twig #1 (Downward gnarled fork) */}
            <path
              d={`M ${twig1X} ${baseHalfThick * 0.45} Q ${twig1X + 18} ${15 * scaleFactor}, ${twig1X + 36} ${20 * scaleFactor}`}
              stroke="#1E1109"
              strokeWidth={Math.max(2, 3.6 * scaleFactor)}
              strokeLinecap="round"
            />
            <path
              d={`M ${twig1X + 4} ${baseHalfThick * 0.45} Q ${twig1X + 18} ${14 * scaleFactor}, ${twig1X + 34} ${19 * scaleFactor}`}
              stroke="#452715"
              strokeWidth={Math.max(0.8, 1.2 * scaleFactor)}
              strokeLinecap="round"
            />

            {/* Forked Twig #2 (Upward slender shoot past talons) */}
            <path
              d={`M ${twig2X} ${-tipHalfThick * 0.9} Q ${twig2X + 14} ${-13 * scaleFactor}, ${twig2X + 28} ${-16 * scaleFactor}`}
              stroke="#1E1109"
              strokeWidth={Math.max(1.5, 2.5 * scaleFactor)}
              strokeLinecap="round"
            />

            {/* Forked Twig #3 (Lower tip fork) */}
            <path
              d={`M ${twig3X} ${tipHalfThick * 1.1} Q ${twig3X + 14} ${10 * scaleFactor}, ${twig3X + 26} ${12 * scaleFactor}`}
              stroke="#1E1109"
              strokeWidth={Math.max(1.4, 2.3 * scaleFactor)}
              strokeLinecap="round"
            />

            {/* Firefly Dewdrops (#2563EB, #FDE68A, #38BDF8) */}
            <circle
              cx={twig1X + 37}
              cy={20 * scaleFactor}
              r={Math.max(2, 2.8 * scaleFactor)}
              fill="#2563EB"
              className="animate-branch-dew"
              style={{ color: "#2563EB" }}
            />
            <circle
              cx={twig2X + 29}
              cy={-16 * scaleFactor}
              r={Math.max(2, 3 * scaleFactor)}
              fill="#FDE68A"
              className="animate-branch-dew"
              style={{ color: "#FDE68A", animationDelay: "0.9s" }}
            />
            <circle
              cx={branchSpan + 7}
              cy={-1}
              r={Math.max(1.8, 2.6 * scaleFactor)}
              fill="#38BDF8"
              className="animate-branch-dew"
              style={{ color: "#38BDF8", animationDelay: "1.6s" }}
            />
          </g>
        </g>
      </svg>

      {/* Fierce Raptor Owl Familiar (Interactive Click-to-Fly) */}
      <button
        id="magical-owl"
        ref={attachOwlNode}
        type="button"
        onClick={flyToNewPerch}
        title="Click your Owl Familiar to send it gliding across the Great Library"
        aria-label="Owl Familiar — click to fly to a new perch"
        style={{
          width: `${boxW}px`,
          height: `${boxH}px`,
          willChange: "transform",
        }}
        className="fixed left-0 top-0 z-[38] flex items-center justify-center bg-transparent p-0 border-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70 rounded-full"
      >
        <svg
          width={boxW}
          height={boxH}
          viewBox="0 0 120 78"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`overflow-visible drop-shadow-[0_8px_14px_rgba(9,15,30,0.34)] ${
            isFlying ? "" : "animate-owl-perch"
          }`}
        >
          {isFlying ? (
            /* === SILENT GLIDE STATE: Razor-Tipped Spread Wings === */
            <g>
              {/* Tail Fan */}
              <path
                d="M52 57 L60 72 L68 57 Z"
                fill="#090F1E"
                stroke="#334155"
                strokeWidth="1"
              />
              <path
                d="M56 59 L60 70 L64 59"
                stroke="#475569"
                strokeWidth="0.8"
              />

              {/* Left Razor-Tipped Spread Wing */}
              <g className="animate-owl-wing-left">
                <path
                  d="M49 34 C38 19, 19 16, 4 21 C10 28, 13 33, 8 36 C16 39, 19 42, 16 46 C26 46, 35 45, 47 47 Z"
                  fill="#090F1E"
                  stroke="#334155"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M46 37 C34 27, 21 25, 11 27"
                  stroke="#334155"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <path
                  d="M45 41 C33 35, 22 35, 14 37"
                  stroke="#475569"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
              </g>

              {/* Right Razor-Tipped Spread Wing */}
              <g className="animate-owl-wing-right">
                <path
                  d="M71 34 C82 19, 101 16, 116 21 C110 28, 107 33, 112 36 C104 39, 101 42, 104 46 C94 46, 85 45, 73 47 Z"
                  fill="#090F1E"
                  stroke="#334155"
                  strokeWidth="1.2"
                  strokeLinejoin="round"
                />
                <path
                  d="M74 37 C86 27, 99 25, 109 27"
                  stroke="#334155"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <path
                  d="M75 41 C87 35, 98 35, 106 37"
                  stroke="#475569"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                />
              </g>

              {/* Torso & Plumage */}
              <ellipse
                cx="60"
                cy="44"
                rx="14"
                ry="16"
                fill="#F1F5F9"
                stroke="#090F1E"
                strokeWidth="1.6"
              />
              {/* Wizarding Blue Collar */}
              <path
                d="M48 33 Q60 39 72 33 L70 37 Q60 42 50 37 Z"
                fill="#1D4ED8"
              />
              {/* Chest Plumage Chevrons */}
              <path
                d="M54 42 L57 45 L60 42 L63 45 L66 42 M53 49 L56.5 52 L60 49 L63.5 52 L67 49"
                stroke="#1E293B"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          ) : (
            /* === PERCHED STATE: Folded Raptor Silhouette & Gripping Talons === */
            <g>
              {/* Tail Feathers Behind Branch */}
              <path
                d="M54 58 L60 73 L66 58 Z"
                fill="#090F1E"
                stroke="#334155"
                strokeWidth="1"
              />

              {/* Folded Dark Raptor Wings */}
              <path
                d="M46 33 C39 40, 39 54, 48 61 L52 57 C47 50, 47 41, 50 35 Z"
                fill="#090F1E"
                stroke="#334155"
                strokeWidth="1.2"
              />
              <path
                d="M74 33 C81 40, 81 54, 72 61 L68 57 C73 50, 73 41, 70 35 Z"
                fill="#090F1E"
                stroke="#334155"
                strokeWidth="1.2"
              />

              {/* Torso */}
              <ellipse
                cx="60"
                cy="45"
                rx="14.5"
                ry="16.5"
                fill="#F1F5F9"
                stroke="#090F1E"
                strokeWidth="1.7"
              />
              {/* Royal Blue Collar */}
              <path
                d="M47.5 34 Q60 40 72.5 34 L70.5 38 Q60 43.5 49.5 38 Z"
                fill="#1D4ED8"
              />
              {/* Plumage Chevrons */}
              <path
                d="M53 43 L56.5 46 L60 43 L63.5 46 L67 43 M52 50 L56 53.5 L60 50 L64 53.5 L68 50"
                stroke="#1E293B"
                strokeWidth="1.45"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Curved Talons Gripping Branch at y ~ 63 (81% of 78) */}
              <path
                d="M53 59 L51 64.5 M55.5 59.5 L55 65 M58 59.5 L58.5 64.5"
                stroke="#F59E0B"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d="M62 59.5 L61.5 64.5 M64.5 59.5 L65 65 M67 59 L69 64.5"
                stroke="#F59E0B"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* === FIERCE HORNED HEAD (Shared Both States) === */}
          <g>
            {/* Horned Ear Tufts */}
            <path
              d="M48 22 L43 10 L54 17 Z"
              fill="#090F1E"
              stroke="#334155"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path
              d="M72 22 L77 10 L66 17 Z"
              fill="#090F1E"
              stroke="#334155"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            {/* Head Crown */}
            <ellipse
              cx="60"
              cy="24.5"
              rx="14"
              ry="11.5"
              fill="#090F1E"
              stroke="#334155"
              strokeWidth="1.2"
            />
            {/* Facial Disc */}
            <path
              d="M48.5 24 C48.5 18.5, 55.5 17.5, 60 21.5 C64.5 17.5, 71.5 18.5, 71.5 24 C71.5 30, 65.5 33.5, 60 33.5 C54.5 33.5, 48.5 30, 48.5 24 Z"
              fill="#F1F5F9"
            />

            {/* Glowing Predator Eyes (#F59E0B) with 4.4s Blink */}
            <g className="animate-owl-eye">
              <circle cx="54.2" cy="24.4" r="3.6" fill="#F59E0B" />
              <circle cx="65.8" cy="24.4" r="3.6" fill="#F59E0B" />
              <ellipse cx="54.2" cy="24.4" rx="1.4" ry="2.4" fill="#090F1E" />
              <ellipse cx="65.8" cy="24.4" rx="1.4" ry="2.4" fill="#090F1E" />
              <circle cx="55.3" cy="23.2" r="0.9" fill="#FFFBEB" />
              <circle cx="66.9" cy="23.2" r="0.9" fill="#FFFBEB" />
            </g>

            {/* Furrowed Fierce Brow */}
            <path
              d="M49 19.5 L58.8 22.8 M71 19.5 L61.2 22.8"
              stroke="#090F1E"
              strokeWidth="2.3"
              strokeLinecap="round"
            />

            {/* Sharp Hooked Beak */}
            <path
              d="M57.8 26.8 L62.2 26.8 L60 32 Z"
              fill="#F59E0B"
              stroke="#92400E"
              strokeWidth="0.7"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </button>
    </>
  );
}
