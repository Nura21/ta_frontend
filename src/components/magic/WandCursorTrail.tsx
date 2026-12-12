"use client";

import React, { useEffect, useRef } from "react";

const THROTTLE_MS = 36;
const REMOVE_AFTER_MS = 740;
const BEAD_COLORS = ["#FDE68A", "#38BDF8", "#2563EB", "#FFFFFF", "#F59E0B"];

export function WandCursorTrail() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (prefersReducedMotion || isCoarsePointer) {
      return;
    }

    let lastSpawn = 0;

    const handleMouseMove = (event: MouseEvent) => {
      const now = performance.now();
      if (now - lastSpawn < THROTTLE_MS) return;
      lastSpawn = now;

      const container = containerRef.current;
      if (!container) return;

      const bead = document.createElement("span");
      const diameter = 3 + Math.random() * 4; // 3-7px
      const dx = (Math.random() * 2 - 1) * 11; // ±11px
      const dy = 10 + Math.random() * 18; // +10 to +28px
      const color =
        BEAD_COLORS[Math.floor(Math.random() * BEAD_COLORS.length)];

      bead.className = "wand-bead";
      bead.style.width = `${diameter.toFixed(1)}px`;
      bead.style.height = `${diameter.toFixed(1)}px`;
      bead.style.left = `${event.clientX - diameter / 2}px`;
      bead.style.top = `${event.clientY - diameter / 2}px`;
      bead.style.backgroundColor = color;
      bead.style.boxShadow = `0 0 ${Math.round(diameter * 1.9)}px ${color}`;
      bead.style.setProperty("--dx", `${dx.toFixed(1)}px`);
      bead.style.setProperty("--dy", `${dy.toFixed(1)}px`);

      container.appendChild(bead);
      window.setTimeout(() => {
        bead.remove();
      }, REMOVE_AFTER_MS);
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[60] overflow-hidden"
    />
  );
}
