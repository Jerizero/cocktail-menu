"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Subheading } from "@/components/ui/Subheading";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { drinks } from "@/data/drinks";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useDrinkNavigation } from "@/hooks/useDrinkNavigation";
import type { RnDStatus } from "@/data/types";

const STATUS_ORDER: RnDStatus[] = [
  "tested",
  "partially-tested",
  "specced",
  "concept",
];

export const RnDSection = () => {
  const shouldReduceMotion = useReducedMotion();
  const { openDrinkModal } = useDrinkNavigation();

  const groupedDrinks = useMemo(() => {
    const groups = new Map<RnDStatus, typeof drinks>();
    for (const status of STATUS_ORDER) {
      const filtered = drinks.filter((d) => d.status === status);
      if (filtered.length > 0) {
        groups.set(status, filtered);
      }
    }
    return groups;
  }, []);

  return (
    <SectionWrapper id="rnd" drift="left">
      {/* Lab grid background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-[0.03]" aria-hidden="true">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="lab-grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#6E3A12" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#lab-grid)" />
        </svg>
      </div>

      <SectionHeading
        title="R&D Lab"
        subtitle="Where each drink stands in development"
      />

      {/* Status Tracker */}
      <div className="mb-16">
        <Subheading tier="section" className="mb-6">
          Menu Status
        </Subheading>

        <div className="space-y-8">
          {STATUS_ORDER.map((status) => {
            const group = groupedDrinks.get(status);
            if (!group) return null;
            return (
              <div key={status}>
                <div className="flex items-center gap-3 mb-3">
                  <StatusBadge status={status} withDot />
                  <span className="text-text-muted text-body-sm">
                    ({group.length})
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {group.map((drink) => (
                    <motion.div
                      key={drink.id}
                      initial={shouldReduceMotion ? {} : { opacity: 0 }}
                      whileInView={{ opacity: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3 }}
                    >
                      <SurfaceCard tone="cream" padding="compact" className="h-full">
                        <button
                          type="button"
                          onClick={() => openDrinkModal(drink.id)}
                          className="font-serif text-text-primary text-body-sm hover:text-amber transition-colors text-left cursor-pointer"
                        >
                          {drink.name} →
                        </button>
                        <p className="text-text-muted text-caption mt-0.5">
                          {drink.subtitle}
                        </p>
                        {drink.testedNotes && (
                          <p className="text-text-secondary text-caption mt-2 leading-relaxed">
                            {drink.testedNotes}
                          </p>
                        )}
                        {drink.openQuestions && (
                          <p className="text-amber/80 text-caption mt-1">
                            Open: {drink.openQuestions}
                          </p>
                        )}
                      </SurfaceCard>
                    </motion.div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </SectionWrapper>
  );
};
