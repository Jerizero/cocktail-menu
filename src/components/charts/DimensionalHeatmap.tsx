"use client";

import { useState, useCallback } from "react";
import { drinks } from "@/data/drinks";
import type { DimensionalScores } from "@/data/types";
import { getHeatmapColor, getHeatmapTextColor } from "@/lib/colors";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useIsMobile } from "@/hooks/useIsMobile";

interface Props {
  activeDimension?: number | null;
  onSelectDrink?: (id: number) => void;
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

// --- Semantic Table Heatmap (Desktop) ---

const DesktopHeatmap = ({ activeDimension, onSelectDrink }: Props) => {
  const shouldReduceMotion = useReducedMotion();
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  const handleRowClick = useCallback(
    (drinkId: number) => {
      onSelectDrink?.(drinkId);
    },
    [onSelectDrink]
  );

  const captionText = `Heatmap of dimensional scores for ${drinks.length} cocktails across ${DIMENSIONS.length} flavor dimensions: ${DIMENSIONS.map((d) => d.label).join(", ")}. Scores range from 0 to 10.`;

  return (
    <div className="w-full max-w-[700px]">
      <table className="w-full border-separate border-spacing-[2px] table-fixed">
        <caption className="sr-only">{captionText}</caption>
        <thead>
          <tr>
            <th scope="col" className="w-[92px] py-2 px-1 text-left">
              <span className="sr-only">Cocktail</span>
            </th>
            {DIMENSIONS.map((dim, colIdx) => {
              const isActive = activeDimension === colIdx;
              const isDimmed = activeDimension != null && !isActive;
              return (
                <th
                  key={dim.key}
                  scope="col"
                  className="py-2 px-0 text-center text-[10.5px] font-semibold leading-tight"
                  style={{
                    color: isActive ? "#8C4310" : "#6E3A12",
                    opacity: isDimmed ? 0.4 : 1,
                    transition: shouldReduceMotion ? "none" : "opacity 250ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  {dim.label}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {drinks.map((drink, rowIdx) => {
            const isHovered = hoveredRow === rowIdx;
            const shortName = getShortName(drink);

            return (
              <tr
                key={drink.id}
                onMouseEnter={() => setHoveredRow(rowIdx)}
                onMouseLeave={() => setHoveredRow(null)}
                onClick={onSelectDrink ? () => handleRowClick(drink.id) : undefined}
                className={onSelectDrink ? "cursor-pointer" : undefined}
                style={{
                  backgroundColor: isHovered ? "rgba(251, 191, 36, 0.12)" : "transparent",
                  transition: shouldReduceMotion ? "none" : "background-color 150ms ease",
                }}
              >
                <th scope="row" className="p-0 text-left font-medium align-middle">
                  {onSelectDrink ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRowClick(drink.id);
                      }}
                      className="w-full text-left px-1.5 py-1.5 rounded text-[12px] font-medium cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#92400E] focus-visible:ring-offset-1 transition-colors"
                      style={{
                        color: isHovered ? "#8C4310" : "#6E3A12",
                      }}
                    >
                      {shortName}
                    </button>
                  ) : (
                    <span
                      className="block px-1.5 py-1.5 text-[12px] font-medium"
                      style={{
                        color: isHovered ? "#8C4310" : "#6E3A12",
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
      <span className="text-[10px] font-semibold text-amber-900 w-12 text-right shrink-0">
        {label}
      </span>
      <div className="relative h-4 flex-1 rounded-sm bg-amber-50 overflow-hidden min-w-0">
        <div
          className={`absolute inset-y-0 left-0 rounded-sm ${shouldReduceMotion ? "" : "transition-all duration-300"}`}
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

const MobileHeatmap = ({ activeDimension, onSelectDrink }: Props) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <ul
      role="list"
      className="space-y-3 list-none p-0 m-0"
      aria-label={`Compact dimensional scores for ${drinks.length} cocktails`}
    >
      {drinks.map((drink) => {
        const cardContent = (
          <>
            <div className="text-[13px] font-semibold text-amber-900 mb-2">
              {getShortName(drink)}
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1">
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
            {onSelectDrink ? (
              <button
                type="button"
                onClick={() => onSelectDrink(drink.id)}
                className="w-full text-left p-3 rounded-lg bg-amber-50/50 border border-amber-100 hover:bg-amber-100/60 active:bg-amber-100 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#92400E] focus-visible:ring-offset-2"
              >
                {cardContent}
              </button>
            ) : (
              <div className="w-full text-left p-3 rounded-lg bg-amber-50/50 border border-amber-100">
                {cardContent}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
};

// --- Main Component ---

export const DimensionalHeatmap = (props: Props) => {
  const isMobile = useIsMobile();

  return isMobile ? <MobileHeatmap {...props} /> : <DesktopHeatmap {...props} />;
};
