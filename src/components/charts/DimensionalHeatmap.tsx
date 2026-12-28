"use client";

import { useId, useState, useCallback } from "react";
import { drinks } from "@/data/drinks";
import { DIMENSIONS, getAriaShortName, getShortName } from "@/lib/chart-data";
import { getHeatmapColor, getHeatmapTextColor } from "@/lib/colors";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useIsMobile } from "@/hooks/useIsMobile";

interface Props {
  activeDimension?: number | null;
  onSelectDrink?: (id: number) => void;
  onSelectDimension?: (index: number | null) => void;
}

const getDrinkDimensionsDescription = (drink: (typeof drinks)[0]): string =>
  DIMENSIONS.map((d) => `${d.label} ${drink.dimensions[d.key]}`).join(", ");

// --- Semantic Table Heatmap (Desktop) ---

const DesktopHeatmap = ({ activeDimension, onSelectDrink, onSelectDimension }: Props) => {
  const idPrefix = useId();
  const shouldReduceMotion = useReducedMotion();
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);
  const [focusedRow, setFocusedRow] = useState<number | null>(null);
  const [hoveredCol, setHoveredCol] = useState<number | null>(null);
  const [focusedCol, setFocusedCol] = useState<number | null>(null);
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

  const captionText = `Heatmap of dimensional scores for ${drinks.length} cocktails across ${DIMENSIONS.length} flavor dimensions: ${DIMENSIONS.map((d) => d.label).join(", ")}. Scores range from 0 to 10.`;

  return (
    <div className="w-full max-w-[780px]" role="group">
      <table className="w-full border-separate border-spacing-[2px] table-fixed">
        <caption className="sr-only">{captionText}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-[116px] py-2 px-1 text-left">
              <span className="sr-only">Cocktail</span>
            </th>
            {DIMENSIONS.map((dim, colIdx) => {
              const isActive = activeDimension === colIdx;
              const isColHovered = hoveredCol === colIdx;
              const isColFocused = focusedCol === colIdx;
              const isColActive = isColHovered || isColFocused;
              const isDimmed = activeDimension != null && !isActive && !isColActive;
              return (
                <th
                  key={dim.key}
                  scope="col"
                  aria-label={dim.label}
                  className="py-1.5 px-0 text-center text-[11px] font-semibold leading-tight"
                  style={{
                    color: isActive || isColActive ? "#8C4310" : "#6E3A12",
                    opacity: isDimmed ? 0.4 : 1,
                    transition: shouldReduceMotion
                      ? "none"
                      : "opacity 250ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  {isDimensionInteractive ? (
                    <button
                      type="button"
                      aria-pressed={isActive}
                      aria-label={`Highlight ${dim.label} dimension`}
                      onClick={() => handleColClick(colIdx)}
                      onMouseEnter={() => setHoveredCol(colIdx)}
                      onMouseLeave={() => setHoveredCol(null)}
                      onFocus={() => setFocusedCol(colIdx)}
                      onBlur={() => setFocusedCol((p) => (p === colIdx ? null : p))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleColClick(colIdx);
                        }
                      }}
                      className={`w-full py-1 px-0.5 rounded-md border cursor-pointer${
                        shouldReduceMotion ? "" : " transition-colors"
                      } ${
                        isActive
                          ? "bg-amber-100/90 border-[#A94E0F]/45"
                          : isColActive
                            ? "bg-amber-50 border-transparent"
                            : "bg-transparent border-transparent"
                      }`}
                    >
                      {dim.label}
                    </button>
                  ) : (
                    dim.label
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {drinks.map((drink, rowIdx) => {
            const isHovered = hoveredRow === rowIdx;
            const isFocused = focusedRow === rowIdx;
            const isRowActive = isHovered || isFocused;
            const shortName = getShortName(drink);
            const descId = `${idPrefix}-row-${drink.id}-desc`;
            const rowDescription = getDrinkDimensionsDescription(drink);

            return (
              <tr
                key={drink.id}
                onMouseEnter={() => setHoveredRow(rowIdx)}
                onMouseLeave={() => setHoveredRow(null)}
                onClick={onSelectDrink ? () => handleRowClick(drink.id) : undefined}
                className={onSelectDrink ? "cursor-pointer" : undefined}
                style={{
                  backgroundColor: isRowActive ? "rgba(251, 191, 36, 0.12)" : "transparent",
                  outline: isFocused ? "2px solid #6E3A12" : undefined,
                  borderRadius: isFocused ? "4px" : undefined,
                  transition: shouldReduceMotion ? "none" : "background-color 150ms ease",
                }}
              >
                <th
                  scope="row"
                  aria-label={shortName}
                  className="p-0 text-left font-medium align-middle"
                >
                  {onSelectDrink ? (
                    <>
                      <button
                        type="button"
                        aria-describedby={descId}
                        onFocus={() => setFocusedRow(rowIdx)}
                        onBlur={() => setFocusedRow((p) => (p === rowIdx ? null : p))}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRowClick(drink.id);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            handleRowClick(drink.id);
                          }
                        }}
                        className={`w-full text-left px-1.5 py-1.5 rounded text-[12px] font-medium cursor-pointer${
                          shouldReduceMotion ? "" : " transition-colors"
                        }`}
                        style={{
                          color: isRowActive ? "#8C4310" : "#6E3A12",
                        }}
                      >
                        {shortName}
                      </button>
                      <span id={descId} className="sr-only">
                        {rowDescription}
                      </span>
                    </>
                  ) : (
                    <span
                      className="block px-1.5 py-1.5 text-[12px] font-medium"
                      style={{
                        color: isRowActive ? "#8C4310" : "#6E3A12",
                      }}
                    >
                      {shortName}
                    </span>
                  )}
                </th>

                {DIMENSIONS.map((dim, colIdx) => {
                  const value = drink.dimensions[dim.key];
                  const bgColor = getHeatmapColor(value);
                  const textColor = getHeatmapTextColor(value);
                  const isActiveCol = activeDimension === colIdx;
                  const isDimmed =
                    activeDimension != null && activeDimension !== colIdx;

                  return (
                    <td
                      key={dim.key}
                      className="h-9 rounded text-center align-middle text-[11px] font-semibold tabular-nums select-none"
                      style={{
                        backgroundColor: bgColor,
                        color: textColor,
                        opacity: isDimmed ? 0.35 : 1,
                        boxShadow: isActiveCol
                          ? "inset 0 0 0 2px rgba(169, 78, 15, 0.7)"
                          : undefined,
                        transition: shouldReduceMotion
                          ? "none"
                          : "opacity 250ms cubic-bezier(0.22, 1, 0.36, 1)",
                      }}
                    >
                      {value}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

// --- Mobile Compact List ---

const MiniBar = ({
  value,
  label,
  dimmed,
  shouldReduceMotion,
}: {
  value: number;
  label: string;
  dimmed: boolean;
  shouldReduceMotion: boolean;
}) => {
  const widthPct = (value / 10) * 100;
  const bgColor = getHeatmapColor(value);
  const textColor = getHeatmapTextColor(value);

  return (
    <div
      className="flex items-center gap-1.5"
      style={{ opacity: dimmed ? 0.35 : 1 }}
    >
      <span className="text-caption font-semibold text-amber-900 w-16 text-right shrink-0 truncate">
        {label}
      </span>
      <div className="relative h-5 flex-1 rounded-sm bg-amber-50 overflow-hidden min-w-0">
        <div
          className={`absolute inset-y-0 left-0 rounded-sm${shouldReduceMotion ? "" : " transition-all duration-300"}`}
          style={{ width: `${widthPct}%`, backgroundColor: bgColor }}
        />
        <span
          className="absolute inset-0 flex items-center justify-center text-caption font-bold tabular-nums"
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
  const shouldReduceMotion = useReducedMotion();
  const isInteractive = Boolean(onSelectDrink);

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
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs border${
                  shouldReduceMotion ? "" : " transition-colors"
                } cursor-pointer ${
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

      <ul className="space-y-3 list-none p-0 m-0">
        {drinks.map((drink) => {
          const cardContent = (
            <>
              <div className="flex items-center justify-between mb-2">
                <span className="text-body-sm font-semibold text-amber-900">
                  {getShortName(drink)}
                </span>
                {isInteractive && (
                  <svg
                    aria-hidden="true"
                    className="w-4 h-4 text-amber-800/50 shrink-0"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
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
                    shouldReduceMotion={shouldReduceMotion}
                  />
                ))}
              </div>
            </>
          );

          return (
            <li key={drink.id}>
              {isInteractive ? (
                <button
                  type="button"
                  onClick={() => onSelectDrink?.(drink.id)}
                  aria-label={`${getAriaShortName(drink)}: ${getDrinkDimensionsDescription(drink)}`}
                  className={`w-full text-left p-3 rounded-card bg-amber-50/50 border border-amber-100 hover:bg-amber-100/60 active:bg-amber-100${
                    shouldReduceMotion ? "" : " transition-colors"
                  } cursor-pointer`}
                >
                  {cardContent}
                </button>
              ) : (
                <div className="w-full text-left p-3 rounded-card bg-amber-50/50 border border-amber-100">
                  {cardContent}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};

// --- Main Component ---

export const DimensionalHeatmap = (props: Props) => {
  const isMobile = useIsMobile();

  return isMobile ? <MobileHeatmap {...props} /> : <DesktopHeatmap {...props} />;
};
