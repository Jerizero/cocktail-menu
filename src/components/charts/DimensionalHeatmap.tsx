"use client";

import { useState, useCallback } from "react";
import { motion } from "framer-motion";
import { drinks } from "@/data/drinks";
import type { DimensionalScores } from "@/data/types";
import { getHeatmapColor, getHeatmapTextColor } from "@/lib/colors";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useIsMobile } from "@/hooks/useIsMobile";

interface Props {
  activeDimension?: number | null;
  onSelectDrink?: (id: number) => void;
  onSelectDimension?: (index: number | null) => void;
}

const DIMENSIONS: { key: keyof DimensionalScores; label: string; initial: string }[] = [
  { key: "boozy", label: "Boozy", initial: "B" },
  { key: "refreshing", label: "Refreshing", initial: "R" },
  { key: "sweet", label: "Sweet", initial: "S" },
  { key: "dry", label: "Dry", initial: "D" },
  { key: "bitter", label: "Bitter", initial: "Bi" },
  { key: "tart", label: "Tart", initial: "T" },
  { key: "weight", label: "Weight", initial: "W" },
  { key: "complexity", label: "Complexity", initial: "C" },
];

const SHORT_NAMES: Record<number, string> = {
  1: "Sueno",
  2: "Chinola",
  3: "Coco Concon",
  4: "Mabi",
  5: "Negroni",
  6: "Mango",
  7: "Cafecito",
  8: "El Sazón",
  9: "Habichuela",
  10: "Tabaquero",
  11: "Pina Colada",
  12: "Malta Flip",
  13: "Mamajuana",
  14: "Mabí NA",
  15: "Guarapo",
};

const getShortName = (drink: (typeof drinks)[0]): string =>
  SHORT_NAMES[drink.id] ?? drink.name.split(" ")[0];

// --- SVG Heatmap (Desktop) ---

const CELL_W = 64;
const CELL_H = 36;
const ROW_LABEL_W = 100;
const COL_HEADER_H = 44;
const PADDING = 8;

const SVG_W = ROW_LABEL_W + DIMENSIONS.length * CELL_W + PADDING * 2;
const SVG_H = COL_HEADER_H + drinks.length * CELL_H + PADDING * 2;

const DesktopHeatmap = ({ activeDimension, onSelectDrink, onSelectDimension }: Props) => {
  const shouldReduceMotion = useReducedMotion();
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [focusedRow, setFocusedRow] = useState<number | null>(null);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);
  const [focusedCol, setFocusedCol] = useState<number | null>(null);
  const isInteractive = Boolean(onSelectDrink);
  const isDimensionInteractive = Boolean(onSelectDimension);

  const handleRowClick = useCallback(
    (drinkId: number) => {
      onSelectDrink?.(drinkId);
    },
    [onSelectDrink]
  );

  const handleColClick = useCallback(
    (colIdx: number) => onSelectDimension?.(activeDimension === colIdx ? null : colIdx),
    [activeDimension, onSelectDimension]
  );

  const ariaLabel = `Heatmap of dimensional scores for ${drinks.length} cocktails across ${DIMENSIONS.length} flavor dimensions: ${DIMENSIONS.map((d) => d.label).join(", ")}. Scores range from 0 to 10.`;

  return (
    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      className="w-full max-w-[700px] overflow-visible"
      role="group"
      aria-label={ariaLabel}
    >
      {/* Column headers */}
      {DIMENSIONS.map((dim, colIdx) => {
        const cellX = ROW_LABEL_W + colIdx * CELL_W + PADDING;
        const x = cellX + CELL_W / 2;
        const isActive = activeDimension === colIdx;
        const isColHovered = hoveredCol === colIdx;
        const isColFocused = focusedCol === colIdx;
        const isColActive = isColHovered || isColFocused;
        return (
          <g
            key={dim.key}
            role={isDimensionInteractive ? "button" : undefined}
            tabIndex={isDimensionInteractive ? 0 : undefined}
            aria-pressed={isDimensionInteractive ? isActive : undefined}
            aria-label={isDimensionInteractive ? `Highlight ${dim.label} dimension` : undefined}
            onClick={isDimensionInteractive ? () => handleColClick(colIdx) : undefined}
            onMouseEnter={isDimensionInteractive ? () => setHoveredCol(colIdx) : undefined}
            onMouseLeave={isDimensionInteractive ? () => setHoveredCol(null) : undefined}
            onFocus={isDimensionInteractive ? () => setFocusedCol(colIdx) : undefined}
            onBlur={isDimensionInteractive ? () => setFocusedCol((p) => (p === colIdx ? null : p)) : undefined}
            onKeyDown={
              isDimensionInteractive
                ? (e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleColClick(colIdx);
                    }
                  }
                : undefined
            }
            style={{ cursor: isDimensionInteractive ? "pointer" : "default" }}
          >
            <rect
              x={cellX + 2}
              y={PADDING + 6}
              width={CELL_W - 4}
              height={COL_HEADER_H - 12}
              rx={6}
              fill={isActive ? "#FEF3C7" : isColActive ? "#FFFBEB" : "transparent"}
              stroke={isColFocused ? "#6E3A12" : isActive ? "#A94E0F" : "transparent"}
              strokeWidth={isColFocused ? 2 : 1}
              strokeOpacity={isColFocused ? 1 : isActive ? 0.45 : 0}
            />
            <text
              x={x}
              y={PADDING + COL_HEADER_H / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              className="text-[12px] font-semibold select-none"
              fill={isActive || isColActive ? "#8C4310" : "#6E3A12"}
              opacity={activeDimension != null && !isActive && !isColActive ? 0.4 : 1}
            >
              {dim.label}
            </text>
          </g>
        );
      })}

      {/* Active column highlight */}
      {activeDimension != null && (
        <motion.rect
          x={ROW_LABEL_W + activeDimension * CELL_W + PADDING - 1}
          y={COL_HEADER_H + PADDING - 1}
          width={CELL_W + 2}
          height={drinks.length * CELL_H + 2}
          rx={4}
          fill="none"
          stroke="#A94E0F"
          strokeWidth={2}
          initial={shouldReduceMotion ? {} : { opacity: 0 }}
          animate={{ opacity: 0.7 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        />
      )}

      {/* Rows */}
      {drinks.map((drink, rowIdx) => {
        const y = COL_HEADER_H + rowIdx * CELL_H + PADDING;
        const isHovered = hoveredRow === rowIdx;
        const isFocused = focusedRow === rowIdx;
        const isRowActive = isHovered || isFocused;

        return (
          <g
            key={drink.id}
            onMouseEnter={() => setHoveredRow(rowIdx)}
            onMouseLeave={() => setHoveredRow(null)}
            onFocus={isInteractive ? () => setFocusedRow(rowIdx) : undefined}
            onBlur={isInteractive ? () => setFocusedRow((p) => (p === rowIdx ? null : p)) : undefined}
            onClick={isInteractive ? () => handleRowClick(drink.id) : undefined}
            style={{ cursor: isInteractive ? "pointer" : "default" }}
            role={isInteractive ? "button" : undefined}
            tabIndex={isInteractive ? 0 : undefined}
            aria-label={isInteractive ? `${getShortName(drink)}: ${DIMENSIONS.map((d) => `${d.label} ${drink.dimensions[d.key]}`).join(", ")}` : undefined}
            onKeyDown={isInteractive ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleRowClick(drink.id);
              }
            } : undefined}
          >
            {/* Row highlight background */}
            {isRowActive && (
              <motion.rect
                x={PADDING}
                y={y}
                width={SVG_W - PADDING * 2}
                height={CELL_H}
                rx={4}
                fill="#FBBF24"
                initial={shouldReduceMotion ? { opacity: 0.12 } : { opacity: 0 }}
                animate={{ opacity: 0.12 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.15 }}
              />
            )}

            {/* Row label */}
            <text
              x={PADDING + 4}
              y={y + CELL_H / 2}
              dominantBaseline="middle"
              className="text-[12px] font-medium"
              fill={isRowActive ? "#8C4310" : "#6E3A12"}
            >
              {getShortName(drink)}
            </text>

            {/* Cells */}
            {DIMENSIONS.map((dim, colIdx) => {
              const value = drink.dimensions[dim.key];
              const cellX = ROW_LABEL_W + colIdx * CELL_W + PADDING;
              const bgColor = getHeatmapColor(value);
              const textColor = getHeatmapTextColor(value);
              const isDimmed =
                activeDimension != null && activeDimension !== colIdx;

              return (
                <g key={dim.key}>
                  <motion.rect
                    x={cellX + 1}
                    y={y + 1}
                    width={CELL_W - 2}
                    height={CELL_H - 2}
                    rx={4}
                    fill={bgColor}
                    initial={shouldReduceMotion ? {} : { opacity: 0 }}
                    animate={{ opacity: isDimmed ? 0.35 : 1 }}
                    transition={{
                      duration: shouldReduceMotion ? 0 : 0.25,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                  <text
                    x={cellX + CELL_W / 2}
                    y={y + CELL_H / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    className="text-[11px] font-semibold tabular-nums"
                    fill={textColor}
                    opacity={isDimmed ? 0.4 : 1}
                  >
                    {value}
                  </text>
                </g>
              );
            })}

            {/* Keyboard focus perimeter stroke */}
            {isFocused && (
              <rect
                x={PADDING}
                y={y}
                width={SVG_W - PADDING * 2}
                height={CELL_H}
                rx={4}
                fill="none"
                stroke="#6E3A12"
                strokeWidth={2}
                className="pointer-events-none"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
};

// --- Mobile Compact List ---

const MiniBar = ({
  value,
  label,
  dimmed,
}: {
  value: number;
  label: string;
  dimmed: boolean;
}) => {
  const widthPct = (value / 10) * 100;
  const bgColor = getHeatmapColor(value);
  const textColor = getHeatmapTextColor(value);

  return (
    <div
      className="flex items-center gap-1.5"
      style={{ opacity: dimmed ? 0.35 : 1 }}
    >
      <span className="text-[10px] font-semibold text-amber-900 w-16 text-right shrink-0 truncate">
        {label}
      </span>
      <div className="relative h-4 flex-1 rounded-sm bg-amber-50 overflow-hidden min-w-0">
        <div
          className="absolute inset-y-0 left-0 rounded-sm transition-all duration-300"
          style={{ width: `${widthPct}%`, backgroundColor: bgColor }}
        />
        <span
          className="absolute inset-0 flex items-center justify-center text-[10px] font-bold tabular-nums"
          style={{ color: value >= 5 ? textColor : "#6E3A12" }}
        >
          {value}
        </span>
      </div>
    </div>
  );
};

const MOBILE_PILLS: { key: string; label: string; idx: number | null }[] = [
  { key: "all", label: "All", idx: null },
  ...DIMENSIONS.map((d, idx) => ({ key: d.key, label: d.label, idx })),
];

const MobileHeatmap = ({ activeDimension, onSelectDrink, onSelectDimension }: Props) => {
  const isInteractive = Boolean(onSelectDrink);
  const Card = isInteractive ? "button" : "div";

  return (
    <div
      className="space-y-3"
      role="group"
      aria-label={`Compact dimensional scores for ${drinks.length} cocktails`}
    >
      {/* Dimension filter pills */}
      {onSelectDimension && (
        <div
          className="flex items-center gap-2 overflow-x-auto scrollbar-hide py-1"
          role="group"
          aria-label="Filter by dimension"
        >
          {MOBILE_PILLS.map(({ key, label, idx }) => {
            const isActive = idx === null ? activeDimension == null : activeDimension === idx;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectDimension(idx === null || isActive ? null : idx)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs border transition-colors cursor-pointer ${
                  isActive
                    ? "bg-amber border-amber text-cream font-semibold shadow-sm"
                    : "bg-amber-50/80 border-amber-200/80 text-warm-brown font-medium hover:bg-amber-100/70"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}

      {drinks.map((drink) => (
        <Card
          key={drink.id}
          {...(isInteractive
            ? {
                type: "button" as const,
                onClick: () => onSelectDrink?.(drink.id),
                "aria-label": `${getShortName(drink)}: ${DIMENSIONS.map(
                  (d) => `${d.label} ${drink.dimensions[d.key]}`
                ).join(", ")}`,
              }
            : {})}
          className={`w-full text-left p-3 rounded-lg bg-amber-50/50 border border-amber-100${
            isInteractive
              ? " hover:bg-amber-100/60 active:bg-amber-100 transition-colors cursor-pointer"
              : ""
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-[13px] font-semibold text-amber-900">
              {getShortName(drink)}
            </span>
            {isInteractive && (
              <svg aria-hidden="true" className="w-4 h-4 text-amber-800/50 shrink-0" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {DIMENSIONS.map((dim, colIdx) => (
              <MiniBar
                key={dim.key}
                value={drink.dimensions[dim.key]}
                label={dim.label}
                dimmed={activeDimension != null && activeDimension !== colIdx}
              />
            ))}
          </div>
        </Card>
      ))}
    </div>
  );
};

// --- Main Component ---

export const DimensionalHeatmap = (props: Props) => {
  const isMobile = useIsMobile();

  return isMobile ? <MobileHeatmap {...props} /> : <DesktopHeatmap {...props} />;
};
