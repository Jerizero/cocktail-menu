"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ChevronDown,
  Droplets,
  FlaskConical,
  SlidersHorizontal,
  type IconComponent,
} from "@/components/ui/Icons";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { techniques } from "@/data/techniques";
import { drinks } from "@/data/drinks";
import { useDrinkNavigation } from "@/hooks/useDrinkNavigation";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import type { TechniqueCategory } from "@/data/types";

/* ─── Category metadata ──────────────────────────────────────────────── */

const CATEGORY_META: Record<
  TechniqueCategory,
  { label: string; Icon: IconComponent }
> = {
  clarification: {
    label: "Clarification",
    Icon: Droplets,
  },
  infusion: {
    label: "Infusion",
    Icon: FlaskConical,
  },
  preparation: {
    label: "Preparation",
    Icon: SlidersHorizontal,
  },
};

const CATEGORY_ORDER: TechniqueCategory[] = [
  "clarification",
  "infusion",
  "preparation",
];

/* ─── Technique card ─────────────────────────────────────────────────── */

interface TechniqueCardProps {
  technique: (typeof techniques)[number];
  isOpen: boolean;
  onToggle: () => void;
  drinkNames: { id: number; name: string }[];
}

const TechniqueCard = ({
  technique,
  isOpen,
  onToggle,
  drinkNames,
}: TechniqueCardProps) => {
  const shouldReduceMotion = useReducedMotion();
  const { openDrinkModal } = useDrinkNavigation();
  const triggerId = `technique-trigger-${technique.id}`;
  const panelId = `technique-panel-${technique.id}`;

  return (
    <SurfaceCard tone="none" padding="none" className={`bg-cream-dark/50 transition-shadow duration-200 ${isOpen ? "border-amber-300/60 shadow-md" : "border-border hover:shadow-sm"}`}>
      <button
        type="button"
        id={triggerId}
        onClick={onToggle}
        className="w-full flex items-center justify-between gap-3 px-5 py-4 text-left cursor-pointer group rounded-card interactive-focus interactive-press"
        aria-expanded={isOpen}
        aria-controls={panelId}
      >
        <span className="font-serif text-lg text-text-primary leading-tight">
          {technique.name}
        </span>
        <span className="flex items-center gap-2.5 shrink-0">
          <span className="px-2.5 py-0.5 bg-amber-50 text-amber-800 text-xs font-medium rounded-full tabular-nums whitespace-nowrap">
            {technique.usedIn.length > 0
              ? `${technique.usedIn.length} drink${technique.usedIn.length !== 1 ? "s" : ""}`
              : "Side project"}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-text-muted shrink-0 ${
              shouldReduceMotion ? "" : "transition-transform duration-200"
            } ${isOpen ? "rotate-180" : ""}`}
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={triggerId}
            initial={shouldReduceMotion ? { opacity: 1 } : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={
              shouldReduceMotion
                ? { duration: 0 }
                : { duration: 0.3, ease: [0.22, 1, 0.36, 1] }
            }
            className="overflow-hidden"
          >
            <div className="px-5 pb-4 space-y-3">
              <div>
                <p className="text-text-muted text-xs uppercase tracking-wider mb-1">
                  Key Notes
                </p>
                <p className="text-text-secondary leading-relaxed text-sm">
                  {technique.keyNotes}
                </p>
              </div>

              {drinkNames.length > 0 ? (
                <div>
                  <p className="text-text-muted text-xs uppercase tracking-wider mb-2">
                    Used in
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {drinkNames.map(({ id, name }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => openDrinkModal(id)}
                        className="px-3 py-1 bg-cream border border-border rounded-full text-sm text-text-primary hover:border-amber-300 hover:bg-amber-50/50 cursor-pointer interactive-focus interactive-press"
                      >
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                technique.sideProject && (
                  <div>
                    <p className="text-text-muted text-xs uppercase tracking-wider mb-2">
                      Side Project
                    </p>
                    <span className="inline-block px-3 py-1 bg-cream border border-border rounded-full text-sm text-text-secondary">
                      {technique.sideProject}
                    </span>
                  </div>
                )
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </SurfaceCard>
  );
};

/* ─── Section ────────────────────────────────────────────────────────── */

export const TechniqueSection = () => {
  const [openId, setOpenId] = useState<string | null>(null);

  const drinkLookup = useMemo(() => {
    const map = new Map<string, { id: number; name: string }[]>();
    for (const technique of techniques) {
      const resolved = technique.usedIn
        .map((id) => {
          const drink = drinks.find((d) => d.id === id);
          return drink ? { id: drink.id, name: drink.name } : null;
        })
        .filter((d): d is { id: number; name: string } => d !== null);
      map.set(technique.id, resolved);
    }
    return map;
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<TechniqueCategory, (typeof techniques)[number][]>();
    for (const cat of CATEGORY_ORDER) {
      map.set(
        cat,
        techniques.filter((t) => t.category === cat),
      );
    }
    return map;
  }, []);

  return (
    <SectionWrapper id="techniques" variant="contained" padding="standard">
      <SectionHeading
        title="Technique Library"
        subtitle="The methods behind the menu"
      />

      <div className="space-y-10">
        {CATEGORY_ORDER.map((category) => {
          const items = grouped.get(category);
          if (!items || items.length === 0) return null;
          const { label, Icon } = CATEGORY_META[category];

          return (
            <div key={category}>
              <Eyebrow as="h3" className="flex items-center gap-2 mb-4">
                <Icon
                  className="w-4 h-4 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{label}</span>
              </Eyebrow>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
                {items.map((technique) => (
                  <TechniqueCard
                    key={technique.id}
                    technique={technique}
                    isOpen={openId === technique.id}
                    onToggle={() =>
                      setOpenId((prev) =>
                        prev === technique.id ? null : technique.id,
                      )
                    }
                    drinkNames={drinkLookup.get(technique.id) ?? []}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </SectionWrapper>
  );
};
