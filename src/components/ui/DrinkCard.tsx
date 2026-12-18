"use client";

import { useId, useMemo } from "react";
import { motion } from "framer-motion";
import type { Drink } from "@/data/types";
import { StatusBadge } from "./StatusBadge";
import { DrinkIllustration } from "./DrinkIllustration";
import { Subheading } from "./Subheading";
import { surfaceCardClasses } from "./SurfaceCard";
import { SPIRIT_COLORS, CATEGORY_COLORS } from "@/lib/colors";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface Props {
  drink: Drink;
  index: number;
  onClick: () => void;
}

const DIMENSION_LABELS: Record<string, string> = {
  boozy: "boozy",
  refreshing: "refreshing",
  sweet: "sweet",
  dry: "dry",
  bitter: "bitter",
  tart: "tart",
  weight: "weight",
  complexity: "complex",
};

export const stripParentheticals = (label: string): string =>
  label
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();

export const DrinkCard = ({ drink, index, onClick }: Props) => {
  const subtitleId = useId();
  const shouldReduceMotion = useReducedMotion();
  const spiritColor = SPIRIT_COLORS[drink.spirits[0]] || CATEGORY_COLORS[drink.category];

  // Top 2 dimensions by score
  const topDimensions = useMemo(() => {
    return (Object.entries(drink.dimensions) as [string, number][])
      .sort(([, a], [, b]) => b - a)
      .slice(0, 2);
  }, [drink.dimensions]);

  // Spirit names for display
  const spiritNames = drink.spirits
    .map(s => s.charAt(0).toUpperCase() + s.slice(1))
    .join(" + ");

  return (
    <motion.article
      tabIndex={-1}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-50px" }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.4,
        delay: shouldReduceMotion ? 0 : index * 0.05,
        ease: [0.22, 1, 0.36, 1],
      }}
      whileHover={shouldReduceMotion ? undefined : { y: -4 }}
      whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
      className={surfaceCardClasses({ padding: "none", className: "group relative text-left w-full h-full flex flex-col items-stretch overflow-hidden transition-shadow duration-300 hover:shadow-lg hover:shadow-amber/5 hover:border-amber/30 focus-within:ring-2 focus-within:ring-amber/40 focus-within:ring-offset-2 focus-within:ring-offset-cream" })}
    >
      {/* Illustration area with drink-color wash */}
      <div
        className="relative w-full flex items-center justify-center py-6 transition-colors duration-300"
        style={{ backgroundColor: `${drink.visual.liquidColor}05` }}
      >
        <div className="group-hover:scale-105 transition-transform duration-500 ease-out">
          <DrinkIllustration visual={drink.visual} size="card" />
        </div>
      </div>

      {/* Info area */}
      <div className="p-4 pt-3 w-full flex-1 flex flex-col">
        <div className="flex items-center gap-2 mb-1.5">
          <span className="text-xs font-medium tabular-nums" style={{ color: spiritColor }}>
            #{drink.id}
          </span>
          <StatusBadge status={drink.status} />
          {drink.region && (
            <span className="flex items-center gap-1 text-xs text-text-muted ml-auto">
              <span className="w-1.5 h-1.5 rounded-full bg-amber" />
              {drink.region === "samana" ? "Samaná" : "Tenares"}
            </span>
          )}
        </div>

        <Subheading tier="card" className="mb-0.5 group-hover:text-amber transition-colors duration-200">
          <button
            type="button"
            onClick={onClick}
            aria-describedby={subtitleId}
            className="text-left cursor-pointer focus:outline-none after:content-[''] after:absolute after:inset-0"
          >
            {drink.name}
          </button>
        </Subheading>
        <p id={subtitleId} className="text-sm text-text-muted mb-1.5">{drink.subtitle}</p>

        {/* Ingredients */}
        <div className="mb-3 space-y-0.5">
          <p className="text-xs text-text-primary font-medium line-clamp-2">{stripParentheticals(drink.base)}</p>
          {drink.modifiers.slice(0, 3).map((mod) => (
            <p key={mod} className="text-caption text-text-muted truncate">{stripParentheticals(mod)}</p>
          ))}
          {drink.modifiers.length > 3 && (
            <p className="text-caption text-text-muted">+{drink.modifiers.length - 3} more</p>
          )}
        </div>

        {/* Top 2 dimension bars */}
        <div className="mt-auto border-t border-border/50 pt-3 space-y-1.5">
          {topDimensions.map(([key, value]) => (
            <div key={key} className="flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-cream-dark overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${value * 10}%`,
                    backgroundColor: spiritColor,
                    opacity: 0.5 + (value / 10) * 0.5,
                  }}
                />
              </div>
              <span className="text-caption text-text-muted w-[80px] shrink-0 text-right tabular-nums">
                {value} {DIMENSION_LABELS[key]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.article>
  );
};
