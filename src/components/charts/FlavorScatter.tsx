"use client";

import { useState, useMemo, useId } from "react";
import { motion } from "framer-motion";
import { drinks } from "@/data/drinks";
import type { Category } from "@/data/types";
import { getAriaShortName, getShortName, getHighestComplexityDrink, getLightestRefreshingDrink } from "@/lib/chart-data";
import { CATEGORY_COLORS } from "@/lib/colors";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useIsMobile } from "@/hooks/useIsMobile";

interface Props {
  onSelectDrink?: (id: number) => void;
  selectedId?: number | null;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  aperitivos: "Aperitivos",
  caracter: "Carácter",
  fuertes: "Fuertes",
  refrescantes: "Refrescantes",
};

// WCAG-compliant scatter dot opacity & label constants
export const SCATTER_UNSELECTED_OPACITY = 0.71;
export const SCATTER_MOBILE_DEFAULT_OPACITY = 0.95;
export const SCATTER_UNSELECTED_MOBILE_TEXT = "#0C0A09";

const CATEGORY_ORDER: Category[] = [
  "aperitivos",
  "caracter",
  "fuertes",
  "refrescantes",
];

// --- Distinct Category Marker Shapes (WCAG 1.4.1) ---

interface MarkerShapeProps {
  category: Category;
  cx: number;
  cy: number;
  r: number;
  fill?: string;
  fillOpacity?: number;
  stroke?: string;
  strokeOpacity?: number;
  strokeWidth?: number;
  className?: string;
}

const CategoryShape = ({
  category,
  cx,
  cy,
  r,
  fill,
  fillOpacity,
  stroke,
  strokeOpacity,
  strokeWidth,
  className,
}: MarkerShapeProps) => {
  switch (category) {
    case "aperitivos":
      return (
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill={fill}
          fillOpacity={fillOpacity}
          stroke={stroke}
          strokeOpacity={strokeOpacity}
          strokeWidth={strokeWidth}
          className={className}
          data-shape="circle"
        />
      );
    case "caracter": {
      const d = r * 1.18;
      const points = `${cx},${cy - d} ${cx + d},${cy} ${cx},${cy + d} ${cx - d},${cy}`;
      return (
        <polygon
          points={points}
          fill={fill}
          fillOpacity={fillOpacity}
          stroke={stroke}
          strokeOpacity={strokeOpacity}
          strokeWidth={strokeWidth}
          className={className}
          data-shape="diamond"
        />
      );
    }
    case "fuertes": {
      const half = r * 0.88;
      return (
        <rect
          x={cx - half}
          y={cy - half}
          width={half * 2}
          height={half * 2}
          rx={Math.max(2, half * 0.35)}
          fill={fill}
          fillOpacity={fillOpacity}
          stroke={stroke}
          strokeOpacity={strokeOpacity}
          strokeWidth={strokeWidth}
          className={className}
          data-shape="rounded-square"
        />
      );
    }
    case "refrescantes": {
      const topY = cy - r * 1.15;
      const botY = cy + r * 0.88;
      const halfW = r * 1.1;
      const points = `${cx},${topY} ${cx + halfW},${botY} ${cx - halfW},${botY}`;
      return (
        <polygon
          points={points}
          fill={fill}
          fillOpacity={fillOpacity}
          stroke={stroke}
          strokeOpacity={strokeOpacity}
          strokeWidth={strokeWidth}
          className={className}
          data-shape="triangle"
        />
      );
    }
  }
};

const CategoryLegendSwatch = ({ category }: { category: Category }) => {
  const color = CATEGORY_COLORS[category];
  switch (category) {
    case "aperitivos":
      return (
        <span
          aria-hidden="true"
          className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: color }}
        />
      );
    case "caracter":
      return (
        <span
          aria-hidden="true"
          className="inline-block w-2.5 h-2.5 rotate-45 shrink-0"
          style={{ backgroundColor: color }}
        />
      );
    case "fuertes":
      return (
        <span
          aria-hidden="true"
          className="inline-block w-2.5 h-2.5 rounded-[2.5px] shrink-0"
          style={{ backgroundColor: color }}
        />
      );
    case "refrescantes":
      return (
        <span
          aria-hidden="true"
          className="inline-block w-3 h-2.5 shrink-0"
          style={{
            backgroundColor: color,
            clipPath: "polygon(50% 0%, 100% 100%, 0% 100%)",
          }}
        />
      );
  }
};

const CategoryLegend = () => (
  <div
    className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 mb-4 px-4 py-2 rounded-full bg-[#FBF7F0]/80 border border-[#E6DCCB]"
    aria-label="Drink category legend"
  >
    {CATEGORY_ORDER.map((category) => (
      <div
        key={category}
        className="flex items-center gap-2 text-xs font-medium text-[#5C564E]"
      >
        <CategoryLegendSwatch category={category} />
        <span>{CATEGORY_LABELS[category]}</span>
      </div>
    ))}
  </div>
);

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
      aria-hidden="true"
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
    <circle aria-hidden="true" cx={toX} cy={toY} r={2.5} fill="#6E3A12" opacity={0.6} />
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
  const labelPlacements = useMemo(() => computeLabelPlacements(), []);
  const captionId = useId();

  const centerX = PLOT_W / 2;
  const centerY = PLOT_H / 2;

  return (
    <figure className="w-full max-w-[640px] flex flex-col items-center m-0">
      <figcaption id={captionId} className="sr-only">
        Scatter plot of {drinks.length} cocktails. X axis: Sweet (left) to Dry (right). Y axis: Light (top) to Heavy (bottom). Marker shape represents category and size represents complexity.
      </figcaption>

      <CategoryLegend />

      <svg
        viewBox={`0 0 ${FULL_W} ${FULL_H}`}
        className="w-full max-w-[640px] overflow-visible"
        role="group"
        aria-labelledby={captionId}
      >
        <g transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
          {/* Quadrant labels */}
          <text aria-hidden="true" x={PLOT_W * 0.15} y={24} textAnchor="middle" className="text-[11px]" fill="var(--text-muted)">
            Sweet &amp; Light
          </text>
          <text aria-hidden="true" x={PLOT_W * 0.85} y={24} textAnchor="middle" className="text-[11px]" fill="var(--text-muted)">
            Dry &amp; Light
          </text>
          <text aria-hidden="true" x={PLOT_W * 0.15} y={PLOT_H - 12} textAnchor="middle" className="text-[11px]" fill="var(--text-muted)">
            Sweet &amp; Heavy
          </text>
          <text aria-hidden="true" x={PLOT_W * 0.85} y={PLOT_H - 12} textAnchor="middle" className="text-[11px]" fill="var(--text-muted)">
            Dry &amp; Heavy
          </text>

          {/* Axis lines through center */}
          <line x1={0} y1={centerY} x2={PLOT_W} y2={centerY} stroke="var(--chart-grid)" strokeWidth={0.75} opacity={1} />
          <line x1={centerX} y1={0} x2={centerX} y2={PLOT_H} stroke="var(--chart-grid)" strokeWidth={0.75} opacity={1} />

          {/* Axis labels */}
          <text aria-hidden="true" x={0} y={centerY - 8} textAnchor="start" className="text-[10px] font-semibold" fill="#8C4310">
            Sweet
          </text>
          <text aria-hidden="true" x={PLOT_W} y={centerY - 8} textAnchor="end" className="text-[10px] font-semibold" fill="#8C4310">
            Dry
          </text>
          <text aria-hidden="true" x={centerX + 8} y={12} textAnchor="start" className="text-[10px] font-semibold" fill="#8C4310">
            Light
          </text>
          <text aria-hidden="true" x={centerX + 8} y={PLOT_H - 4} textAnchor="start" className="text-[10px] font-semibold" fill="#8C4310">
            Heavy
          </text>

          {/* Interactive category-shaped markers */}
          {drinks.map((drink, i) => {
            const pos = getPosition(drink);
            const color = CATEGORY_COLORS[drink.category];
            const categoryLabel = CATEGORY_LABELS[drink.category];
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
                onMouseEnter={() => setHoveredId(drink.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setFocusedId(drink.id)}
                onBlur={() => setFocusedId((prev) => (prev === drink.id ? null : prev))}
                onClick={() => onSelectDrink?.(drink.id)}
                style={{ cursor: onSelectDrink ? "pointer" : "default" }}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                aria-label={`${getAriaShortName(drink)}: ${categoryLabel}, Sweet ${drink.dimensions.sweet}, Dry ${drink.dimensions.dry}, Bitter ${drink.dimensions.bitter}, Weight ${drink.dimensions.weight}, Complexity ${drink.dimensions.complexity}`}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelectDrink?.(drink.id);
                  }
                }}
              >
                {/* Selection / keyboard focus ring matching marker shape */}
                {(isSelected || isFocused) && (
                  <motion.g
                    style={{ transformBox: "fill-box", transformOrigin: "center" }}
                    initial={shouldReduceMotion || !isSelected ? { opacity: 0.9, scale: 1 } : { opacity: 0.85, scale: 1 }}
                    animate={
                      isSelected && !shouldReduceMotion
                        ? { opacity: [0.9, 0.45, 0.9], scale: [1, 1.1, 1] }
                        : { opacity: 0.95, scale: 1 }
                    }
                    transition={
                      isSelected && !shouldReduceMotion
                        ? { duration: 2, repeat: Infinity, ease: "easeInOut" }
                        : { duration: 0 }
                    }
                  >
                    <CategoryShape
                      category={drink.category}
                      cx={pos.x}
                      cy={pos.y}
                      r={pos.r + 4.5}
                      fill="none"
                      stroke={isFocused || isSelected ? "#6E3A12" : color}
                      strokeWidth={2}
                      className="pointer-events-none"
                    />
                  </motion.g>
                )}

                <motion.g
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                  initial={shouldReduceMotion ? false : { scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.45,
                    delay: shouldReduceMotion ? 0 : i * 0.035,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <CategoryShape
                    category={drink.category}
                    cx={pos.x}
                    cy={pos.y}
                    r={pos.r}
                    fill={color}
                    fillOpacity={baseOpacity}
                    stroke={isSelected || isActive ? "#6E3A12" : color}
                    strokeOpacity={1}
                    strokeWidth={isSelected || isActive ? 2 : isUnselected ? 1.5 : 1}
                  />
                </motion.g>
                {/* Desktop renders external short-name labels below rather than in-dot drink IDs */}
              </g>
            );
          })}

          {/* Direct labels */}
          {drinks.map((drink) => {
            const placement = labelPlacements.find((p) => p.drinkId === drink.id);
            if (!placement) return null;
            const isEmphasized = hoveredId === drink.id || selectedId === drink.id || focusedId === drink.id;

            return (
              <text
                key={`label-${drink.id}`}
                aria-hidden="true"
                x={placement.x}
                y={placement.y}
                textAnchor={placement.anchor}
                dominantBaseline="middle"
                className={`text-[11px] pointer-events-none ${isEmphasized ? "font-semibold" : "font-medium"}`}
                fill={isEmphasized ? "#6E3A12" : "#8C4310"}
                opacity={isEmphasized ? 1 : 0.85}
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
    </figure>
  );
};

// --- Mobile Scatter (numbered shaped markers + category legend + drink key) ---

const MobileScatter = ({ onSelectDrink, selectedId }: Props) => {
  const shouldReduceMotion = useReducedMotion();
  const [focusedId, setFocusedId] = useState<number | null>(null);
  const captionId = useId();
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
    const r = 6.5 + (complexity / 10) * 7.5;
    return { x, y, r };
  };

  const centerX = M_PLOT_W / 2;
  const centerY = M_PLOT_H / 2;

  return (
    <figure className="w-full m-0">
      <figcaption id={captionId} className="sr-only">
        Scatter plot of {drinks.length} cocktails. X axis: Sweet to Dry. Y axis: Light to Heavy. Marker shape represents category and size represents complexity.
      </figcaption>

      <CategoryLegend />

      <svg
        viewBox={`0 0 ${MOBILE_W} ${MOBILE_H}`}
        className="w-full max-w-[360px] mx-auto overflow-visible"
        role="group"
        aria-labelledby={captionId}
      >
        <g transform={`translate(${M_MARGIN.left}, ${M_MARGIN.top})`}>
          {/* Axis lines */}
          <line x1={0} y1={centerY} x2={M_PLOT_W} y2={centerY} stroke="var(--chart-grid)" strokeWidth={0.75} opacity={1} />
          <line x1={centerX} y1={0} x2={centerX} y2={M_PLOT_H} stroke="var(--chart-grid)" strokeWidth={0.75} opacity={1} />

          {/* Axis labels */}
          <text aria-hidden="true" x={0} y={-8} className="text-[9px] font-semibold" fill="#8C4310">Sweet</text>
          <text aria-hidden="true" x={M_PLOT_W} y={-8} textAnchor="end" className="text-[9px] font-semibold" fill="#8C4310">Dry</text>
          <text aria-hidden="true" x={centerX + 4} y={8} className="text-[9px] font-semibold" fill="#8C4310">Light</text>
          <text aria-hidden="true" x={centerX + 4} y={M_PLOT_H - 2} className="text-[9px] font-semibold" fill="#8C4310">Heavy</text>

          {/* Numbered, keyboard-accessible shaped markers */}
          {drinks.map((drink, i) => {
            const pos = getMobilePos(drink);
            const color = CATEGORY_COLORS[drink.category];
            const categoryLabel = CATEGORY_LABELS[drink.category];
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
                aria-label={isInteractive ? `${getAriaShortName(drink)}: ${categoryLabel}, Sweet ${drink.dimensions.sweet}, Dry ${drink.dimensions.dry}, Bitter ${drink.dimensions.bitter}, Weight ${drink.dimensions.weight}, Complexity ${drink.dimensions.complexity}` : undefined}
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

                {(isSelected || isFocused) && (
                  <CategoryShape
                    category={drink.category}
                    cx={pos.x}
                    cy={pos.y}
                    r={pos.r + 3.5}
                    fill="none"
                    stroke="#6E3A12"
                    strokeWidth={2}
                    className="pointer-events-none"
                  />
                )}
                <motion.g
                  style={{ transformBox: "fill-box", transformOrigin: "center" }}
                  initial={shouldReduceMotion ? false : { scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    duration: shouldReduceMotion ? 0 : 0.4,
                    delay: shouldReduceMotion ? 0 : i * 0.03,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  <CategoryShape
                    category={drink.category}
                    cx={pos.x}
                    cy={pos.y}
                    r={pos.r}
                    fill={color}
                    fillOpacity={dotOpacity}
                    stroke={isSelected || isFocused ? "#6E3A12" : color}
                    strokeOpacity={1}
                    strokeWidth={isSelected || isFocused ? 2 : isUnselected ? 1.5 : 1}
                  />
                </motion.g>

                <text
                  aria-hidden="true"
                  x={pos.x}
                  y={drink.category === "refrescantes" ? pos.y + 1.5 : pos.y}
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

      {/* Drink legend / key */}
      <div className="mt-3 grid grid-cols-2 gap-x-2 gap-y-1.5 px-2">
        {drinks.map((drink) => {
          const isSelected = selectedId === drink.id;
          const categoryLabel = CATEGORY_LABELS[drink.category];
          const shortName = getShortName(drink);
          return (
            <button
              key={drink.id}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${drink.id} ${shortName}, ${categoryLabel}`}
              onClick={() => onSelectDrink?.(drink.id)}
              className={`touch-target flex items-center gap-1.5 min-w-0 w-full text-left py-2 px-2 rounded-md cursor-pointer interactive-focus interactive-press ${
                isSelected ? "bg-amber/10 font-semibold" : "hover:bg-amber-50"
              }`}
            >
              <span className="relative w-5 h-5 flex items-center justify-center shrink-0">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" className="absolute inset-0 m-auto">
                  <CategoryShape
                    category={drink.category}
                    cx={9}
                    cy={9}
                    r={7.5}
                    fill={CATEGORY_COLORS[drink.category]}
                  />
                </svg>
                <span
                  className="relative z-10 text-[9px] font-bold tabular-nums leading-none"
                  style={{
                    color: "#FFFBEB",
                    marginTop: drink.category === "refrescantes" ? "2px" : "0px",
                  }}
                >
                  {drink.id}
                </span>
              </span>
              <span className="text-caption text-amber-900 truncate">
                {shortName}
              </span>
            </button>
          );
        })}
      </div>
    </figure>
  );
};

// --- Main Component ---

export const FlavorScatter = (props: Props) => {
  const isMobile = useIsMobile(500);

  return isMobile ? <MobileScatter {...props} /> : <DesktopScatter {...props} />;
};
