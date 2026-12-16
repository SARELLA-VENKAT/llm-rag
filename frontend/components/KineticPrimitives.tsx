"use client";

import React, { useRef, useState, useEffect, useId } from "react";
import { motion, useMotionValue, useSpring } from "framer-motion";

/**
 * HoverForce — cursor-reactive spring attract/repel wrapper
 * Adapted from FIXA_PLANNER CODE/HoverForce_Prod.js for React 19 + Framer Motion.
 */
export function HoverForce({
  children,
  className = "",
  style,
  threshold = 190,
  animationDistance = 14,
  mode = "attract",
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  threshold?: number;
  animationDistance?: number;
  mode?: "attract" | "repel";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 320, damping: 24, mass: 0.7 });
  const y = useSpring(rawY, { stiffness: 320, damping: 24, mass: 0.7 });

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.innerWidth <= 809) return;

    const onMove = (e: MouseEvent) => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist < threshold && dist > 0) {
        const strength = (1 - dist / threshold) * animationDistance;
        const mult = mode === "attract" ? 1 : -1;
        rawX.set((dx / dist) * strength * mult);
        rawY.set((dy / dist) * strength * mult);
      } else {
        rawX.set(0);
        rawY.set(0);
      }
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [threshold, animationDistance, mode, rawX, rawY]);

  return (
    <motion.div ref={ref} className={className} style={{ ...style, x, y }}>
      {children}
    </motion.div>
  );
}

/**
 * SplitHoverText — staggered dual-layer kinetic character animation
 * Inspired by frontend_design split-letter interactive buttons & links.
 */
export function SplitHoverText({ text }: { text: string }) {
  return (
    <span
      style={{
        position: "relative",
        display: "inline-flex",
        overflow: "hidden",
        lineHeight: 1.2,
      }}
      className="split-hover-wrap"
    >
      <span style={{ display: "inline-flex" }} aria-hidden="false">
        {text.split("").map((ch, idx) => (
          <span
            key={idx}
            className="split-char-top"
            style={{
              display: "inline-block",
              transition: `transform 0.36s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 14}ms`,
            }}
          >
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </span>
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          display: "inline-flex",
        }}
      >
        {text.split("").map((ch, idx) => (
          <span
            key={idx}
            className="split-char-bottom"
            style={{
              display: "inline-block",
              transform: "translateY(115%)",
              transition: `transform 0.36s cubic-bezier(0.22, 1, 0.36, 1) ${idx * 14}ms`,
            }}
          >
            {ch === " " ? "\u00A0" : ch}
          </span>
        ))}
      </span>
    </span>
  );
}

/**
 * MarqueeStrip — seamless infinite horizontal marquee using [data-marqy] CSS
 * Adapted from frontend_design/3k9-onrok7n76.css
 */
export function MarqueeStrip({
  items,
  pauseOnHover = true,
}: {
  items: { label: string; tag?: string }[];
  pauseOnHover?: boolean;
}) {
  return (
    <div
      data-marqy=""
      data-direction="left"
      data-pause-on-hover={pauseOnHover ? "true" : undefined}
      aria-label="Capabilities marquee"
    >
      <div data-marqy-inner="">
        {[0, 1].map((dup) => (
          <div key={dup} data-marqy-content="" aria-hidden={dup === 1}>
            {items.map((item, i) => (
              <div
                key={`${dup}-${i}`}
                data-marqy-item=""
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "0 24px",
                  whiteSpace: "nowrap",
                  fontSize: "12px",
                  color: "#514e48",
                }}
              >
                <span
                  style={{
                    width: 22,
                    height: 22,
                    display: "grid",
                    placeItems: "center",
                    borderRadius: "50%",
                    background: "#efebe3",
                    color: "#72584e",
                    fontSize: "10px",
                    fontFamily: '"Geist Mono", monospace',
                  }}
                >
                  {item.tag || "✓"}
                </span>
                <strong style={{ fontWeight: 600 }}>{item.label}</strong>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * BlossomCarousel — grab-to-scroll horizontal snap track with step buttons
 * Adapted from frontend_design/41dd7myy6mu18.css
 */
export function BlossomCarousel({
  children,
  label = "Carousel",
}: {
  children: React.ReactNode;
  label?: string;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const startX = useRef(0);
  const scrollStart = useRef(0);

  const scrollByCard = (dir: -1 | 1) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 340, behavior: "smooth" });
  };

  return (
    <div>
      <div
        ref={trackRef}
        data-blossom-carousel=""
        aria-label={label}
        onMouseDown={(e) => {
          if (!trackRef.current) return;
          setDragging(true);
          startX.current = e.pageX - trackRef.current.offsetLeft;
          scrollStart.current = trackRef.current.scrollLeft;
        }}
        onMouseLeave={() => setDragging(false)}
        onMouseUp={() => setDragging(false)}
        onMouseMove={(e) => {
          if (!dragging || !trackRef.current) return;
          e.preventDefault();
          const x = e.pageX - trackRef.current.offsetLeft;
          trackRef.current.scrollLeft = scrollStart.current - (x - startX.current);
        }}
      >
        {children}
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 14 }}>
        <button
          type="button"
          onClick={() => scrollByCard(-1)}
          aria-label="Previous card"
          style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            border: "1px solid #d7cec4",
            background: "#fffdfa",
            color: "#24231f",
            display: "grid",
            placeItems: "center",
          }}
        >
          ←
        </button>
        <button
          type="button"
          onClick={() => scrollByCard(1)}
          aria-label="Next card"
          style={{
            width: 34,
            height: 34,
            borderRadius: "50%",
            border: "1px solid #d7cec4",
            background: "#fffdfa",
            color: "#24231f",
            display: "grid",
            placeItems: "center",
          }}
        >
          →
        </button>
      </div>
    </div>
  );
}

/**
 * GooeyFilter — SVG gooey filter utility adapted from FIXA_PLANNER CODE/Gooey_Prod.js
 */
export function GooeyFilter({ id, intensity = 8 }: { id?: string; intensity?: number }) {
  const autoId = useId().replace(/:/g, "");
  const filterId = id || `goo-${autoId}`;
  return (
    <svg style={{ position: "absolute", width: 0, height: 0 }} aria-hidden="true">
      <defs>
        <filter id={filterId}>
          <feGaussianBlur in="SourceGraphic" stdDeviation={intensity} result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -8"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
    </svg>
  );
}
