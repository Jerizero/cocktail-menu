"use client";

import { useState, useMemo, useRef, useId } from "react";
import { motion, useInView } from "framer-motion";
import { drinks } from "@/data/drinks";
import type { Spirit } from "@/data/types";
import { SPIRIT_COLORS } from "@/lib/colors";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface Props {
  highlightSpirit?: string;
  onHighlightSpirit?: (spirit: string | null) => void;
  onHighlight?: (spirit: Spirit | null) => void;
}

interface SpiritCount {
  spirit: Spirit;
  count: number;
  drinkIds: number[];
}

export const SPIRIT_LABELS: Record<Spirit, string> = {
  rum: "Rum",
  cognac: "Cognac",
  gin: "Gin",
  scotch: "Scotch",
  rye: "Rye",
  vodka: "Vodka",
  aquavit: "Aquavit",
  bourbon: "Bourbon",
  mezcal: "Mezcal",
  clairin: "Clairin",
};

const computeSpiritCounts = (): SpiritCount[] => {
  const map = new Map<Spirit, number[]>();

  for (const drink of drinks) {
    for (const spirit of drink.spirits) {
      const existing = map.get(spirit) ?? [];
      existing.push(drink.id);
      map.set(spirit, existing);
    }
  }

  const counts: SpiritCount[] = [];
  for (const [spirit, drinkIds] of map) {
    counts.push({ spirit, count: drinkIds.length, drinkIds });
  }

  // Sort descending by count, then alphabetically for ties
  counts.sort((a, b) => b.count - a.count || a.spirit.localeCompare(b.spirit));

  return counts;
};

// SVG arc path helper — draws an arc segment for the donut
const describeArc = (
  cx: number,
  cy: number,
  radius: number,
  startAngle: number,
  endAngle: number,
  thickness: number,
): string => {
  const outerR = radius;
  const innerR = radius - thickness;

  // Clamp sweep to avoid full-circle rendering issues
  const sweep = Math.min(endAngle - startAngle, 359.99);
  const endAdj = startAngle + sweep;

  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;

  const outerStart = {
    x: cx + outerR * Math.cos(toRad(startAngle)),
    y: cy + outerR * Math.sin(toRad(startAngle)),
  };
  const outerEnd = {
    x: cx + outerR * Math.cos(toRad(endAdj)),
    y: cy + outerR * Math.sin(toRad(endAdj)),
  };
  const innerStart = {
    x: cx + innerR * Math.cos(toRad(endAdj)),
    y: cy + innerR * Math.sin(toRad(endAdj)),
  };
  const innerEnd = {
    x: cx + innerR * Math.cos(toRad(startAngle)),
    y: cy + innerR * Math.sin(toRad(startAngle)),
  };

  const largeArc = sweep > 180 ? 1 : 0;

  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerStart.x} ${innerStart.y}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${innerEnd.x} ${innerEnd.y}`,
    "Z",
  ].join(" ");
};

// Distinct SVG pattern overlay for each spirit (WCAG 1.4.1 non-color encoding)
const renderSpiritPatternDef = (spirit: Spirit, patternId: string, baseColor: string) => {
  const ink = "#FDFCFA";

  switch (spirit) {
    case "rum":
      // Subtle solid with fine stipple
      return (
        <pattern key={spirit} id={patternId} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={baseColor} />
          <circle cx="2" cy="2" r="0.8" fill={ink} fillOpacity="0.35" />
          <circle cx="6" cy="6" r="0.8" fill={ink} fillOpacity="0.35" />
        </pattern>
      );
    case "cognac":
      // Forward diagonal stripes (/)
      return (
        <pattern key={spirit} id={patternId} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="7" fill={baseColor} />
          <line x1="0" y1="0" x2="0" y2="7" stroke={ink} strokeWidth="2" strokeOpacity="0.45" />
        </pattern>
      );
    case "gin":
      // Polka dots
      return (
        <pattern key={spirit} id={patternId} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={baseColor} />
          <circle cx="4" cy="4" r="1.8" fill={ink} fillOpacity="0.5" />
        </pattern>
      );
    case "aquavit":
      // Reverse diagonal stripes (\) — distinct from vodka which shares #4A5A63
      return (
        <pattern key={spirit} id={patternId} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
          <rect width="7" height="7" fill={baseColor} />
          <line x1="0" y1="0" x2="0" y2="7" stroke={ink} strokeWidth="2.2" strokeOpacity="0.55" />
        </pattern>
      );
    case "bourbon":
      // Checkerboard squares
      return (
        <pattern key={spirit} id={patternId} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={baseColor} />
          <rect x="0" y="0" width="4" height="4" fill={ink} fillOpacity="0.32" />
          <rect x="4" y="4" width="4" height="4" fill={ink} fillOpacity="0.32" />
        </pattern>
      );
    case "clairin":
      // Concentric rings
      return (
        <pattern key={spirit} id={patternId} width="9" height="9" patternUnits="userSpaceOnUse">
          <rect width="9" height="9" fill={baseColor} />
          <circle cx="4.5" cy="4.5" r="2.6" fill="none" stroke={ink} strokeWidth="1.2" strokeOpacity="0.55" />
        </pattern>
      );
    case "mezcal":
      // Diamond / crosshatch — distinct from rum which shares #A94E0F
      return (
        <pattern key={spirit} id={patternId} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={baseColor} />
          <path d="M 0 4 L 4 0 L 8 4 L 4 8 Z" fill="none" stroke={ink} strokeWidth="1.3" strokeOpacity="0.55" />
        </pattern>
      );
    case "rye":
      // Vertical stripes (|)
      return (
        <pattern key={spirit} id={patternId} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill={baseColor} />
          <line x1="3" y1="0" x2="3" y2="6" stroke={ink} strokeWidth="1.8" strokeOpacity="0.48" />
        </pattern>
      );
    case "scotch":
      // Crosshatch grid (+)
      return (
        <pattern key={spirit} id={patternId} width="8" height="8" patternUnits="userSpaceOnUse">
          <rect width="8" height="8" fill={baseColor} />
          <path d="M 0 4 H 8 M 4 0 V 8" stroke={ink} strokeWidth="1.2" strokeOpacity="0.48" />
        </pattern>
      );
    case "vodka":
      // Horizontal stripes (—) — distinct from aquavit which shares #4A5A63
      return (
        <pattern key={spirit} id={patternId} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill={baseColor} />
          <line x1="0" y1="3" x2="6" y2="3" stroke={ink} strokeWidth="1.8" strokeOpacity="0.52" />
        </pattern>
      );
  }
};

// Chart layout constants (expanded viewBox for non-overlapping arc callout labels)
const VIEW_W = 420;
const VIEW_H = 310;
const CX = VIEW_W / 2;
const CY = VIEW_H / 2;
const OUTER_RADIUS = 104;
const THICKNESS = 32;
const GAP_DEGREES = 2;

interface ArcCallout {
  spirit: Spirit;
  label: string;
  count: number;
  anchorX: number;
  anchorY: number;
  elbowX: number;
  elbowY: number;
  labelX: number;
  labelY: number;
  side: "left" | "right";
}

export const SpiritBars = ({
  highlightSpirit,
  onHighlightSpirit,
  onHighlight,
}: Props) => {
  const handleHighlight = onHighlightSpirit ?? onHighlight ?? null;
  const shouldReduceMotion = useReducedMotion();
  const containerRef = useRef<HTMLElement>(null);
  const isInView = useInView(containerRef, { once: true, margin: "-50px" });
  const [hoveredSpirit, setHoveredSpirit] = useState<string | null>(null);
  const [focusedSpirit, setFocusedSpirit] = useState<string | null>(null);
  const baseId = `spirit-bars-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const captionId = `${baseId}-caption`;

  const getPatternId = (spirit: Spirit) => `${baseId}-pattern-${spirit}`;
  const getLegendPatternId = (spirit: Spirit) =>
    `${baseId}-legend-pattern-${spirit}`;

  const spiritCounts = useMemo(() => computeSpiritCounts(), []);
  // Total spirit occurrences across drinks (used for arc proportions and center subtitle)
  const totalSpiritOccurrences = useMemo(
    () => spiritCounts.reduce((sum, s) => sum + s.count, 0),
    [spiritCounts],
  );
  const alcoholicDrinkCount = useMemo(
    () => drinks.filter((d) => d.spirits.length > 0).length,
    [],
  );
  const uniqueSpirits = spiritCounts.length;

  // Compute arc segments
  const arcs = useMemo(() => {
    const totalGap = GAP_DEGREES * spiritCounts.length;
    const available = 360 - totalGap;

    return spiritCounts.map((item, idx) => {
      const prevCount = spiritCounts.slice(0, idx).reduce((s, x) => s + x.count, 0);
      const startAngle =
        totalSpiritOccurrences > 0
          ? (prevCount / totalSpiritOccurrences) * available + idx * GAP_DEGREES
          : idx * GAP_DEGREES;
      const sweep =
        totalSpiritOccurrences > 0
          ? (item.count / totalSpiritOccurrences) * available
          : 0;
      const endAngle = startAngle + sweep;

      return {
        ...item,
        startAngle,
        endAngle,
        midAngle: startAngle + sweep / 2,
        path: describeArc(CX, CY, OUTER_RADIUS, startAngle, endAngle, THICKNESS),
      };
    });
  }, [spiritCounts, totalSpiritOccurrences]);

  // Compute collision-free callout label positions for all 10 arcs
  const callouts = useMemo<ArcCallout[]>(() => {
    const raw = arcs.map((arc) => {
      const midRad = ((arc.midAngle - 90) * Math.PI) / 180;
      const anchorX = CX + (OUTER_RADIUS + 2) * Math.cos(midRad);
      const anchorY = CY + (OUTER_RADIUS + 2) * Math.sin(midRad);
      const elbowX = CX + (OUTER_RADIUS + 16) * Math.cos(midRad);
      const elbowY = CY + (OUTER_RADIUS + 16) * Math.sin(midRad);
      const side: "left" | "right" = arc.midAngle >= 180 ? "left" : "right";
      return {
        spirit: arc.spirit,
        label: SPIRIT_LABELS[arc.spirit],
        count: arc.count,
        anchorX,
        anchorY,
        elbowX,
        elbowY,
        labelX: side === "right" ? CX + OUTER_RADIUS + 26 : CX - OUTER_RADIUS - 26,
        labelY: elbowY,
        side,
      };
    });

    const minSpacing = 20;
    const topBound = 16;
    const bottomBound = VIEW_H - 16;

    const distributeSide = (items: ArcCallout[]) => {
      items.sort((a, b) => a.labelY - b.labelY);
      // Push overlapping labels downward
      for (let i = 1; i < items.length; i++) {
        if (items[i].labelY - items[i - 1].labelY < minSpacing) {
          items[i].labelY = items[i - 1].labelY + minSpacing;
        }
      }
      // Clamp bottom and push upward if needed
      if (items.length > 0 && items[items.length - 1].labelY > bottomBound) {
        items[items.length - 1].labelY = bottomBound;
        for (let i = items.length - 2; i >= 0; i--) {
          if (items[i + 1].labelY - items[i].labelY < minSpacing) {
            items[i].labelY = items[i + 1].labelY - minSpacing;
          }
        }
      }
      // Clamp top
      if (items.length > 0 && items[0].labelY < topBound) {
        items[0].labelY = topBound;
        for (let i = 1; i < items.length; i++) {
          if (items[i].labelY - items[i - 1].labelY < minSpacing) {
            items[i].labelY = items[i - 1].labelY + minSpacing;
          }
        }
      }
    };

    const leftItems = raw.filter((c) => c.side === "left");
    const rightItems = raw.filter((c) => c.side === "right");
    distributeSide(leftItems);
    distributeSide(rightItems);

    return [...rightItems, ...leftItems];
  }, [arcs]);

  const handleArcClick = (spirit: string) => {
    if (!handleHighlight) return;
    if (highlightSpirit === spirit) {
      handleHighlight(null);
    } else {
      handleHighlight(spirit as Spirit);
    }
  };

  const captionText = `Donut chart showing spirit distribution across ${alcoholicDrinkCount} cocktails. ${spiritCounts
    .map(
      (s) =>
        `${SPIRIT_LABELS[s.spirit]}: ${s.count} drink${s.count !== 1 ? "s" : ""}`,
    )
    .join(". ")}.`;

  return (
    <figure ref={containerRef} className="w-full flex flex-col items-center m-0">
      <figcaption id={captionId} className="sr-only">
        {captionText}
      </figcaption>

      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        className="w-full max-w-[420px] overflow-visible"
        role="group"
        aria-labelledby={captionId}
        aria-label={captionText}
      >
        <defs>
          {arcs.map((arc) =>
            renderSpiritPatternDef(
              arc.spirit,
              getPatternId(arc.spirit),
              SPIRIT_COLORS[arc.spirit] ?? "#6E3A12",
            ),
          )}
        </defs>

        {/* Arc segments */}
        {arcs.map((arc, i) => {
          const color = SPIRIT_COLORS[arc.spirit] ?? "#6E3A12";
          const patternUrl = `url(#${getPatternId(arc.spirit)})`;
          const isHighlighted = highlightSpirit === arc.spirit;
          const isDimmed =
            highlightSpirit != null && highlightSpirit !== arc.spirit;
          const isHovered = hoveredSpirit === arc.spirit;
          const isFocused = focusedSpirit === arc.spirit;

          // Compute slight outward translation for hover/focus/highlight
          const midRad = ((arc.midAngle - 90) * Math.PI) / 180;
          const translateDist = isHighlighted ? 6 : isHovered || isFocused ? 4 : 0;
          const tx = Math.cos(midRad) * translateDist;
          const ty = Math.sin(midRad) * translateDist;

          return (
            <motion.g
              key={arc.spirit}
              onMouseEnter={() => setHoveredSpirit(arc.spirit)}
              onMouseLeave={() => setHoveredSpirit(null)}
              onFocus={() => setFocusedSpirit(arc.spirit)}
              onBlur={() =>
                setFocusedSpirit((prev) => (prev === arc.spirit ? null : prev))
              }
              onClick={() => handleArcClick(arc.spirit)}
              style={{ cursor: handleHighlight ? "pointer" : "default" }}
              role="button"
              tabIndex={0}
              aria-pressed={isHighlighted}
              aria-label={`${SPIRIT_LABELS[arc.spirit]}: ${arc.count} drink${arc.count !== 1 ? "s" : ""}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleArcClick(arc.spirit);
                }
              }}
            >
              {/* Pattern-filled arc path */}
              <motion.path
                d={arc.path}
                fill={patternUrl}
                stroke="#FDFCFA"
                strokeWidth={0.75}
                initial={
                  shouldReduceMotion
                    ? { opacity: isDimmed ? 0.25 : 0.92 }
                    : { opacity: 0, scale: 0.8 }
                }
                animate={
                  isInView || shouldReduceMotion
                    ? {
                        opacity: isDimmed
                          ? 0.25
                          : isHighlighted || isHovered || isFocused
                            ? 1
                            : 0.92,
                        scale: 1,
                        translateX: tx,
                        translateY: ty,
                      }
                    : { opacity: 0, scale: 0.8 }
                }
                transition={{
                  opacity: { duration: shouldReduceMotion ? 0 : 0.2 },
                  scale: {
                    duration: shouldReduceMotion ? 0 : 0.6,
                    delay: shouldReduceMotion ? 0 : i * 0.06,
                    ease: [0.22, 1, 0.36, 1],
                  },
                  translateX: {
                    duration: shouldReduceMotion ? 0 : 0.25,
                    ease: [0.22, 1, 0.36, 1],
                  },
                  translateY: {
                    duration: shouldReduceMotion ? 0 : 0.25,
                    ease: [0.22, 1, 0.36, 1],
                  },
                }}
                style={{ transformOrigin: `${CX}px ${CY}px` }}
              />

              {/* Highlight glow ring */}
              {isHighlighted && (
                <motion.path
                  d={arc.path}
                  fill="none"
                  stroke={color}
                  strokeWidth={2}
                  initial={shouldReduceMotion ? {} : { opacity: 0 }}
                  animate={{
                    opacity: 0.75,
                    translateX: tx,
                    translateY: ty,
                  }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.2 }}
                  style={{
                    filter: `drop-shadow(0 0 4px ${color})`,
                    transformOrigin: `${CX}px ${CY}px`,
                  }}
                />
              )}

              {/* Keyboard focus outline */}
              {isFocused && (
                <motion.path
                  d={arc.path}
                  fill="none"
                  stroke="#1C1917"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  initial={false}
                  animate={{ translateX: tx, translateY: ty }}
                  transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
                  style={{ transformOrigin: `${CX}px ${CY}px`, pointerEvents: "none" }}
                />
              )}
            </motion.g>
          );
        })}

        {/* Concise arc callout labels (non-color identification) */}
        <g aria-hidden="true" className="pointer-events-none">
          {callouts.map((c) => {
            const isHighlighted = highlightSpirit === c.spirit;
            const isHovered = hoveredSpirit === c.spirit;
            const isFocused = focusedSpirit === c.spirit;
            const isDimmed =
              highlightSpirit != null && highlightSpirit !== c.spirit;
            return (
              <g key={`callout-${c.spirit}`} opacity={isDimmed ? 0.3 : 1}>
                <polyline
                  points={`${c.anchorX},${c.anchorY} ${c.elbowX},${c.labelY} ${c.labelX + (c.side === "right" ? -4 : 4)},${c.labelY}`}
                  fill="none"
                  stroke="#8C6A4A"
                  strokeWidth={0.85}
                  strokeOpacity={isHighlighted || isHovered || isFocused ? 0.9 : 0.55}
                />
                <text
                  x={c.labelX}
                  y={c.labelY}
                  textAnchor={c.side === "right" ? "start" : "end"}
                  dominantBaseline="central"
                  className={`text-[10.5px] tabular-nums ${isHighlighted || isHovered || isFocused ? "font-semibold" : "font-medium"}`}
                  fill={isHighlighted || isHovered || isFocused ? "#6E3A12" : "#5C564E"}
                >
                  {c.label} ({c.count})
                </text>
              </g>
            );
          })}
        </g>

        {/* Center label */}
        <g data-testid="spirit-donut-center" aria-hidden="true">
          <text
            x={CX}
            y={CY - 16}
            textAnchor="middle"
            dominantBaseline="central"
            className="text-[26px] font-bold tabular-nums"
            fill="#6E3A12"
          >
            {uniqueSpirits}
          </text>
          <text
            x={CX}
            y={CY + 3}
            textAnchor="middle"
            dominantBaseline="central"
            className="text-[10px] font-medium uppercase tracking-wider"
            fill="#9A6A10"
          >
            Spirits
          </text>
          <text
            x={CX}
            y={CY + 18}
            textAnchor="middle"
            dominantBaseline="central"
            className="text-[10px] font-medium tabular-nums"
            fill="#8C4310"
          >
            {alcoholicDrinkCount} Drinks
          </text>
          <text
            x={CX}
            y={CY + 31}
            textAnchor="middle"
            dominantBaseline="central"
            className="text-[9px] font-normal tabular-nums"
            fill="#78716C"
          >
            {totalSpiritOccurrences} spirit uses
          </text>
        </g>
      </svg>

      {/* Legend — patterned swatches matching each arc */}
      <div className="flex flex-wrap justify-center gap-x-2 gap-y-1.5 mt-4 max-w-[360px]">
        {arcs.map((arc) => {
          const color = SPIRIT_COLORS[arc.spirit] ?? "#6E3A12";
          const isDimmed =
            highlightSpirit != null && highlightSpirit !== arc.spirit;
          const isHighlighted = highlightSpirit === arc.spirit;
          const legendPatternId = getLegendPatternId(arc.spirit);
          const patternUrl = `url(#${legendPatternId})`;

          return (
            <button
              key={arc.spirit}
              type="button"
              aria-pressed={isHighlighted}
              className={`touch-target flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-caption font-medium cursor-pointer interactive-focus interactive-press ${
                isHighlighted ? "bg-amber/10" : "hover:bg-cream-dark/80"
              }`}
              style={{
                color: isDimmed ? "#8C7B68" : "#6E3A12",
                opacity: isDimmed ? 0.55 : 1,
              }}
              onClick={() => handleArcClick(arc.spirit)}
              onMouseEnter={() => setHoveredSpirit(arc.spirit)}
              onMouseLeave={() => setHoveredSpirit(null)}
              onFocus={() => setFocusedSpirit(arc.spirit)}
              onBlur={() =>
                setFocusedSpirit((prev) => (prev === arc.spirit ? null : prev))
              }
            >
              <svg
                aria-hidden="true"
                width="13"
                height="13"
                viewBox="0 0 13 13"
                className="shrink-0 transition-transform duration-200"
                style={{
                  transform: isHighlighted ? "scale(1.15)" : "scale(1)",
                }}
              >
                <defs>
                  {renderSpiritPatternDef(arc.spirit, legendPatternId, color)}
                </defs>
                <rect
                  x="0.75"
                  y="0.75"
                  width="11.5"
                  height="11.5"
                  rx="3"
                  fill={patternUrl}
                  stroke="#6E3A12"
                  strokeOpacity="0.35"
                  strokeWidth="0.75"
                />
              </svg>
              {SPIRIT_LABELS[arc.spirit]}
              <span className="tabular-nums text-caption opacity-75">
                {arc.count}
              </span>
            </button>
          );
        })}
      </div>
    </figure>
  );
};
