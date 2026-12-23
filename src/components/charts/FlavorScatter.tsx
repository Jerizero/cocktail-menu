"use client";

import { useState, useMemo, useRef, type MouseEvent } from "react";
import { motion } from "framer-motion";
import { drinks } from "@/data/drinks";
import { getAriaShortName, getShortName, getHighestComplexityDrink, getLightestRefreshingDrink } from "@/lib/chart-data";
import { CATEGORY_COLORS } from "@/lib/colors";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useIsMobile } from "@/hooks/useIsMobile";

interface Props {
  onSelectDrink?: (id: number) => void;
  selectedId?: number | null;
}

// WCAG-compliant scatter dot opacity & label constants
export const SCATTER_UNSELECTED_OPACITY = 0.71;
export const SCATTER_MOBILE_DEFAULT_OPACITY = 0.95;
export const SCATTER_UNSELECTED_MOBILE_TEXT = "#0C0A09";

// Layout constants
const MARGIN = { top: 50, right: 40, bottom: 50, left: 50 };
const FULL_W = 640;
const FULL_H = 500;
const PLOT_W = FULL_W - MARGIN.left - MARGIN.right;
const PLOT_H = FULL_H - MARGIN.top - MARGIN.bottom;

// Map drink to plot coordinates
export const getPosition = (drink: (typeof drinks)[0]) => {
  const { sweet, dry, weight, complexity } = drink.dimensions;
  // X: sweet (left) to dry (right)
  const x = ((dry - sweet + 10) / 20) * PLOT_W;
  // Y: light (top) to heavy (bottom)
  const y = (weight / 10) * PLOT_H;
  // Radius: complexity mapped to 8-20px
  const r = 8 + (complexity / 10) * 12;
  return { x, y, r };
};

// Minimum SVG radius for desktop hit targets so smaller dots reach >= 24px CSS
const MIN_DESKTOP_HIT_RADIUS = 13;

// Resolve a pointer coordinate in plot-local SVG space to the best matching dot index.
// Every dot has an effective hit radius of Math.max(pos.r, minRadius). When hit areas
// overlap, direct hits inside a painted disc (dist <= pos.r) take priority over expanded
// transparent halos (nearest center among painted discs), and halo-only hits pick the
// dot with the smallest distance outside its painted edge (tie-broken by center distance).
export const findNearestDesktopDotIndex = (
  px: number,
  py: number,
  positions: { x: number; y: number; r: number }[],
  minRadius = MIN_DESKTOP_HIT_RADIUS,
): number => {
  let bestPaintedIdx = -1;
  let bestPaintedDist = Infinity;
  let bestHaloIdx = -1;
  let bestHaloEdgeDist = Infinity;
  let bestHaloCenterDist = Infinity;

  for (let i = 0; i < positions.length; i++) {
    const pos = positions[i];
    const dist = Math.hypot(px - pos.x, py - pos.y);
    const hitR = Math.max(pos.r, minRadius);
    if (dist > hitR) continue;

    if (dist <= pos.r) {
      if (dist < bestPaintedDist) {
        bestPaintedDist = dist;
        bestPaintedIdx = i;
      }
    } else {
      const edgeDist = dist - pos.r;
      if (
        edgeDist < bestHaloEdgeDist ||
        (edgeDist === bestHaloEdgeDist && dist < bestHaloCenterDist)
      ) {
        bestHaloEdgeDist = edgeDist;
        bestHaloCenterDist = dist;
        bestHaloIdx = i;
      }
    }
  }

  return bestPaintedIdx !== -1 ? bestPaintedIdx : bestHaloIdx;
};

// Simple label collision avoidance
export interface LabelPlacement {
  drinkId: number;
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
  offsetX: number;
  offsetY: number;
}

export const estimateLabelRect = (x: number, y: number, anchor: "start" | "middle" | "end", name: string) => {
  const w = name.length * 6.5;
  const h = 14;
  return { x: anchor === "start" ? x : anchor === "middle" ? x - w / 2 : x - w, y: y - h / 2, w, h };
};

export const computeLabelPlacements = (): LabelPlacement[] => {
  const placements: LabelPlacement[] = [];
  const occupied = drinks.map((d) => {
    const p = getPosition(d);
    return { x: p.x - p.r - 4, y: p.y - p.r - 4, w: (p.r + 4) * 2, h: (p.r + 4) * 2 };
  });

  for (const drink of drinks) {
    const pos = getPosition(drink);
    const name = getShortName(drink);
    const candidates: { anchor: "start" | "middle" | "end"; ox: number; oy: number }[] = [
      { anchor: "start", ox: pos.r + 6, oy: 0 }, { anchor: "end", ox: -(pos.r + 6), oy: 0 },
      { anchor: "middle", ox: 0, oy: -(pos.r + 12) }, { anchor: "middle", ox: 0, oy: pos.r + 14 },
      { anchor: "start", ox: pos.r + 4, oy: -(pos.r + 10) }, { anchor: "end", ox: -(pos.r + 4), oy: -(pos.r + 10) },
      { anchor: "start", ox: pos.r + 4, oy: pos.r + 12 }, { anchor: "end", ox: -(pos.r + 4), oy: pos.r + 12 },
      { anchor: "middle", ox: 0, oy: -(pos.r + 24) }, { anchor: "middle", ox: 0, oy: pos.r + 26 },
      { anchor: "start", ox: pos.r + 6, oy: -12 }, { anchor: "start", ox: pos.r + 6, oy: 12 },
      { anchor: "end", ox: -(pos.r + 6), oy: -12 }, { anchor: "end", ox: -(pos.r + 6), oy: 12 },
    ];

    let placed = false;
    for (const c of candidates) {
      const rect = estimateLabelRect(pos.x + c.ox, pos.y + c.oy, c.anchor, name);

      const collides = occupied.some(
        (o) =>
          rect.x < o.x + o.w &&
          rect.x + rect.w > o.x &&
          rect.y < o.y + o.h &&
          rect.y + rect.h > o.y
      );

      if (!collides && rect.x >= -10 && rect.x + rect.w <= PLOT_W + 20 && rect.y >= -10 && rect.y + rect.h <= PLOT_H + 20) {
        placements.push({
          drinkId: drink.id,
          x: pos.x + c.ox,
          y: pos.y + c.oy,
          anchor: c.anchor,
          offsetX: c.ox,
          offsetY: c.oy,
        });
        occupied.push({ x: rect.x - 2, y: rect.y - 2, w: rect.w + 4, h: rect.h + 4 });
        placed = true;
        break;
      }
    }

    if (!placed) {
      placements.push({
        drinkId: drink.id,
        x: pos.x + pos.r + 6,
        y: pos.y,
        anchor: "start",
        offsetX: pos.r + 6,
        offsetY: 0,
      });
    }
  }

  return placements;
};

// --- Annotation arrow component ---
const Annotation = ({
  fromX,
  fromY,
  toX,
  toY,
  text,
  textAnchor = "start",
}: {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  text: string;
  textAnchor?: "start" | "middle" | "end" | "inherit";
}) => (
  <g>
    <line
      x1={fromX}
      y1={fromY}
      x2={toX}
      y2={toY}
      stroke="#6E3A12"
      strokeWidth={1}
      strokeDasharray="3 2"
      opacity={0.6}
    />
    {/* Arrow tip */}
    <circle cx={toX} cy={toY} r={2.5} fill="#6E3A12" opacity={0.6} />
    <text
      x={fromX}
      y={fromY - 6}
      textAnchor={textAnchor}
      className="text-[11px] font-medium italic"
      fill="#6E3A12"
    >
      {text}
    </text>
  </g>
);

// --- Desktop Scatter ---

const DesktopScatter = ({ onSelectDrink, selectedId }: Props) => {
  const shouldReduceMotion = useReducedMotion();
  const [hoveredId, setHoveredId] = useState<number | null>(null);
  const [focusedId, setFocusedId] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const plotRef = useRef<SVGGElement | null>(null);
  const labelPlacements = useMemo(() => computeLabelPlacements(), []);
  const drinkPositions = useMemo(() => drinks.map(getPosition), []);

  const resolveDrinkId = (
    e: MouseEvent<SVGGElement>,
    fallbackId: number,
  ): number => {
    // Keyboard-activated clicks or synthetic events without pointer coordinates
    if (e.clientX === 0 && e.clientY === 0) return fallbackId;
    const svg = svgRef.current;
    const plot = plotRef.current;
    if (
      !svg ||
      !plot ||
      typeof svg.createSVGPoint !== "function" ||
      typeof plot.getScreenCTM !== "function"
    ) {
      return fallbackId;
    }
    const ctm = plot.getScreenCTM();
    if (!ctm) return fallbackId;
    let inverse: DOMMatrix;
    try {
      inverse = ctm.inverse();
    } catch {
      return fallbackId;
    }
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const local = pt.matrixTransform(inverse);
    const idx = findNearestDesktopDotIndex(local.x, local.y, drinkPositions);
    return idx !== -1 ? drinks[idx].id : fallbackId;
  };

  const centerX = PLOT_W / 2;
  const centerY = PLOT_H / 2;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${FULL_W} ${FULL_H}`}
      className="w-full max-w-[640px] overflow-visible"
      role="group"
      aria-label={`Scatter plot of ${drinks.length} cocktails. X axis: Sweet (left) to Dry (right). Y axis: Light (top) to Heavy (bottom). Dot size represents complexity.`}
    >
      <g ref={plotRef} transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
        {/* Quadrant labels */}
        <text x={PLOT_W * 0.15} y={24} textAnchor="middle" className="text-[11px]" fill="var(--text-muted)">
          Sweet &amp; Light
        </text>
        <text x={PLOT_W * 0.85} y={24} textAnchor="middle" className="text-[11px]" fill="var(--text-muted)">
          Dry &amp; Light
        </text>
        <text x={PLOT_W * 0.15} y={PLOT_H - 12} textAnchor="middle" className="text-[11px]" fill="var(--text-muted)">
          Sweet &amp; Heavy
        </text>
        <text x={PLOT_W * 0.85} y={PLOT_H - 12} textAnchor="middle" className="text-[11px]" fill="var(--text-muted)">
          Dry &amp; Heavy
        </text>

        {/* Axis lines through center */}
        <line x1={0} y1={centerY} x2={PLOT_W} y2={centerY} stroke="var(--chart-grid)" strokeWidth={0.75} opacity={1} />
        <line x1={centerX} y1={0} x2={centerX} y2={PLOT_H} stroke="var(--chart-grid)" strokeWidth={0.75} opacity={1} />

        {/* Axis labels */}
        <text x={0} y={centerY - 8} textAnchor="start" className="text-[10px] font-semibold" fill="#8C4310">
          Sweet
        </text>
        <text x={PLOT_W} y={centerY - 8} textAnchor="end" className="text-[10px] font-semibold" fill="#8C4310">
          Dry
        </text>
        <text x={centerX + 8} y={12} textAnchor="start" className="text-[10px] font-semibold" fill="#8C4310">
          Light
        </text>
        <text x={centerX + 8} y={PLOT_H - 4} textAnchor="start" className="text-[10px] font-semibold" fill="#8C4310">
          Heavy
        </text>

        {/* Dots */}
        {drinks.map((drink, i) => {
          const pos = drinkPositions[i];
          const needsHitExpansion = pos.r < MIN_DESKTOP_HIT_RADIUS;
          const color = CATEGORY_COLORS[drink.category];
          const isHovered = hoveredId === drink.id;
          const isFocused = focusedId === drink.id;
          const isActive = isHovered || isFocused;
          const isSelected = selectedId === drink.id;
          const hasSelection = selectedId != null;
          const isUnselected = hasSelection && !isSelected && !isActive;
          const baseOpacity = isUnselected ? SCATTER_UNSELECTED_OPACITY : isActive || isSelected ? 1 : 0.75;

          return (
            <g
              key={drink.id}
              onMouseEnter={(e) => setHoveredId(resolveDrinkId(e, drink.id))}
              onMouseMove={(e) => setHoveredId(resolveDrinkId(e, drink.id))}
              onMouseLeave={() => setHoveredId(null)}
              onFocus={() => setFocusedId(drink.id)}
              onBlur={() => setFocusedId((prev) => (prev === drink.id ? null : prev))}
              onClick={(e) => onSelectDrink?.(resolveDrinkId(e, drink.id))}
              style={{ cursor: onSelectDrink ? "pointer" : "default" }}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              aria-label={`${getAriaShortName(drink)}: Sweet ${drink.dimensions.sweet}, Dry ${drink.dimensions.dry}, Bitter ${drink.dimensions.bitter}, Weight ${drink.dimensions.weight}, Complexity ${drink.dimensions.complexity}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onSelectDrink?.(drink.id);
                }
              }}
            >
              {/* Invisible hit area so smaller dots unconditionally reach >= 24px target size */}
              {needsHitExpansion && (
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={MIN_DESKTOP_HIT_RADIUS}
                  fill="transparent"
                />
              )}
              {/* Pulsing selection ring */}
              {isSelected && !shouldReduceMotion && (
                <motion.circle
                  cx={pos.x}
                  cy={pos.y}
                  r={pos.r + 4}
                  fill="none"
                  stroke={color}
                  strokeWidth={2}
                  pointerEvents="none"
                  initial={{ opacity: 0.8, scale: 1 }}
                  animate={{ opacity: [0.8, 0.3, 0.8], scale: [1, 1.15, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                />
              )}
              {isSelected && shouldReduceMotion && (
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={pos.r + 4}
                  fill="none"
                  stroke={color}
                  strokeWidth={2}
                  opacity={0.8}
                  pointerEvents="none"
                />
              )}
              {/* Keyboard focus ring */}
              {isFocused && (
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={pos.r + 4}
                  fill="none"
                  stroke="#6E3A12"
                  strokeWidth={2}
                  className="pointer-events-none"
                />
              )}
              <motion.circle
                cx={pos.x}
                cy={pos.y}
                r={pos.r}
                fill={color}
                fillOpacity={baseOpacity}
                stroke={isSelected || isActive ? "#6E3A12" : color}
                strokeOpacity={1}
                strokeWidth={isSelected || isActive ? 2 : isUnselected ? 1.5 : 1}
                initial={
                  shouldReduceMotion
                    ? {}
                    : { r: 0, fillOpacity: 0 }
                }
                animate={{
                  r: pos.r,
                  fillOpacity: baseOpacity,
                }}
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.5,
                  delay: shouldReduceMotion ? 0 : i * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
              {/* Desktop renders external short-name labels below rather than in-dot drink IDs */}
            </g>
          );
        })}

        {/* Direct labels */}
        {drinks.map((drink) => {
          const placement = labelPlacements.find((p) => p.drinkId === drink.id);
          if (!placement) return null;

          const isLabelActive = hoveredId === drink.id || focusedId === drink.id;

          return (
            <text
              key={`label-${drink.id}`}
              x={placement.x}
              y={placement.y}
              textAnchor={placement.anchor}
              dominantBaseline="middle"
              className="text-[11px] font-medium pointer-events-none"
              fill={isLabelActive ? "#6E3A12" : "#8C4310"}
              opacity={isLabelActive ? 1 : 0.85}
            >
              {getShortName(drink)}
            </text>
          );
        })}

        {/* Annotation callouts */}
        {(() => {
          const highestComplexity = getHighestComplexityDrink(drinks);
          const lightestRefreshing = getLightestRefreshingDrink(drinks);
          if (!highestComplexity || !lightestRefreshing) return null;

          const hcPos = getPosition(highestComplexity);
          const lrPos = getPosition(lightestRefreshing);

          return (
            <>
              <Annotation
                fromX={hcPos.x - 10}
                fromY={hcPos.y - 34}
                toX={hcPos.x - hcPos.r * 0.45}
                toY={hcPos.y - hcPos.r * 0.9 - 2}
                text={`Highest complexity: ${highestComplexity.dimensions.complexity}/10`}
                textAnchor="end"
              />
              <Annotation
                fromX={lrPos.x + 36}
                fromY={lrPos.y - 30}
                toX={lrPos.x + lrPos.r * 0.72 + 2}
                toY={lrPos.y - lrPos.r * 0.72 - 2}
                text="Lightest & most refreshing"
              />
            </>
          );
        })()}
      </g>
    </svg>
  );
};

// --- Mobile Scatter (numbered dots + legend) ---

const MobileScatter = ({ onSelectDrink, selectedId }: Props) => {
  const shouldReduceMotion = useReducedMotion();
  const [focusedId, setFocusedId] = useState<number | null>(null);
  const isInteractive = Boolean(onSelectDrink);
  const MOBILE_W = 360;
  const MOBILE_H = 320;
  const M_MARGIN = { top: 36, right: 20, bottom: 36, left: 36 };
  const M_PLOT_W = MOBILE_W - M_MARGIN.left - M_MARGIN.right;
  const M_PLOT_H = MOBILE_H - M_MARGIN.top - M_MARGIN.bottom;

  const getMobilePos = (drink: (typeof drinks)[0]) => {
    const { sweet, dry, weight, complexity } = drink.dimensions;
    const x = ((dry - sweet + 10) / 20) * M_PLOT_W;
    const y = (weight / 10) * M_PLOT_H;
    const r = 6 + (complexity / 10) * 8;
    return { x, y, r };
  };

  const centerX = M_PLOT_W / 2;
  const centerY = M_PLOT_H / 2;

  return (
    <div>
      <svg
        viewBox={`0 0 ${MOBILE_W} ${MOBILE_H}`}
        className="w-full max-w-[360px] mx-auto overflow-visible"
        role="group"
        aria-label={`Scatter plot of ${drinks.length} cocktails. X: Sweet to Dry. Y: Light to Heavy.`}
      >
        <g transform={`translate(${M_MARGIN.left}, ${M_MARGIN.top})`}>
          {/* Axis lines */}
          <line x1={0} y1={centerY} x2={M_PLOT_W} y2={centerY} stroke="var(--chart-grid)" strokeWidth={0.75} opacity={1} />
          <line x1={centerX} y1={0} x2={centerX} y2={M_PLOT_H} stroke="var(--chart-grid)" strokeWidth={0.75} opacity={1} />

          {/* Axis labels */}
          <text x={0} y={-8} className="text-[9px] font-semibold" fill="#8C4310">Sweet</text>
          <text x={M_PLOT_W} y={-8} textAnchor="end" className="text-[9px] font-semibold" fill="#8C4310">Dry</text>
          <text x={centerX + 4} y={8} className="text-[9px] font-semibold" fill="#8C4310">Light</text>
          <text x={centerX + 4} y={M_PLOT_H - 2} className="text-[9px] font-semibold" fill="#8C4310">Heavy</text>

          {/* Numbered dots */}
          {drinks.map((drink, i) => {
            const pos = getMobilePos(drink);
            const color = CATEGORY_COLORS[drink.category];
            const isSelected = selectedId === drink.id;
            const isFocused = focusedId === drink.id;
            const hasSelection = selectedId != null;
            const isUnselected = hasSelection && !isSelected && !isFocused;
            const dotOpacity = isUnselected ? SCATTER_UNSELECTED_OPACITY : isSelected || isFocused ? 1 : SCATTER_MOBILE_DEFAULT_OPACITY;

            return (
              <g
                key={drink.id}
                onFocus={isInteractive ? () => setFocusedId(drink.id) : undefined}
                onBlur={isInteractive ? () => setFocusedId((prev) => (prev === drink.id ? null : prev)) : undefined}
                onClick={isInteractive ? () => onSelectDrink?.(drink.id) : undefined}
                style={{ cursor: isInteractive ? "pointer" : "default" }}
                role={isInteractive ? "button" : undefined}
                tabIndex={isInteractive ? 0 : undefined}
                aria-pressed={isInteractive ? isSelected : undefined}
                aria-label={isInteractive ? `${getAriaShortName(drink)}: Sweet ${drink.dimensions.sweet}, Dry ${drink.dimensions.dry}, Bitter ${drink.dimensions.bitter}, Weight ${drink.dimensions.weight}, Complexity ${drink.dimensions.complexity}` : undefined}
                onKeyDown={isInteractive ? (e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectDrink?.(drink.id);
                  }
                } : undefined}
              >
                {/* Invisible hit area for touch targets */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={pos.r + 8}
                  fill="transparent"
                />
                {isFocused && (
                  <circle cx={pos.x} cy={pos.y} r={pos.r + 4} fill="none" stroke="#6E3A12" strokeWidth={2} className="pointer-events-none" />
                )}
                <motion.circle
                  cx={pos.x}
                  cy={pos.y}
                  r={pos.r}
                  fill={color}
                  fillOpacity={dotOpacity}
                  stroke={isSelected || isFocused ? "#6E3A12" : color}
                  strokeOpacity={1}
                  strokeWidth={isSelected || isFocused ? 2 : isUnselected ? 1.5 : 1}
                  initial={shouldReduceMotion ? {} : { r: 0 }}
                  animate={{ r: pos.r, fillOpacity: dotOpacity }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.4,
                    delay: shouldReduceMotion ? 0 : i * 0.03,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                />
                <text
                  x={pos.x}
                  y={pos.y}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="text-[9px] font-bold pointer-events-none"
                  fill={isUnselected ? SCATTER_UNSELECTED_MOBILE_TEXT : "#FFFBEB"}
                >
                  {drink.id}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Legend / key */}
      <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1.5 px-2">
        {drinks.map((drink) => (
          <button
            key={drink.id}
            type="button"
            aria-pressed={selectedId === drink.id}
            onClick={() => onSelectDrink?.(drink.id)}
            className={`touch-target flex items-center gap-1.5 min-w-0 w-full text-left py-2 px-2 rounded-md cursor-pointer interactive-focus interactive-press ${
              selectedId === drink.id ? "bg-amber/10" : "hover:bg-amber-50"
            }`}
          >
            <span
              className="w-4 h-4 rounded-full text-[9px] font-bold flex items-center justify-center shrink-0"
              style={{
                backgroundColor: CATEGORY_COLORS[drink.category],
                color: "#FFFBEB",
              }}
            >
              {drink.id}
            </span>
            <span className="text-[11px] text-amber-900 truncate">
              {getShortName(drink)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

// --- Main Component ---

export const FlavorScatter = (props: Props) => {
  const isMobile = useIsMobile(500);

  return isMobile ? <MobileScatter {...props} /> : <DesktopScatter {...props} />;
};
