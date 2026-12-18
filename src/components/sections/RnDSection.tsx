"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowRight } from "@/components/ui/Icons";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { SectionHeading } from "@/components/ui/SectionHeading";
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
      <SectionHeading
        title="R&D Lab"
        subtitle="Where each drink stands in development"
      />

      {/* Status Tracker */}
      <div className="mb-16">
        <h3 className="font-serif text-xl text-text-primary mb-6">
          Menu Status
        </h3>

        <div className="space-y-8">
          {STATUS_ORDER.map((status) => {
            const group = groupedDrinks.get(status);
            if (!group) return null;
            return (
              <div key={status}>
                <div className="flex items-center gap-3 mb-3">
                  <StatusBadge status={status} withDot />
                  <span className="text-text-muted text-sm">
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
                      className="bg-cream-dark border border-border rounded-lg px-4 py-3 h-full flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => openDrinkModal(drink.id)}
                        className="inline-flex items-center gap-1.5 font-serif text-text-primary text-sm hover:text-amber transition-colors text-left cursor-pointer"
                      >
                        <span>{drink.name}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      </button>
                      <p className="text-text-muted text-xs mt-0.5">
                        {drink.subtitle}
                      </p>
                      {(drink.testedNotes || drink.openQuestions) && (
                        <div className="mt-3 pt-2.5 border-t border-border/60 space-y-1.5">
                          {drink.testedNotes && (
                            <p className="text-text-secondary text-xs leading-relaxed">
                              {drink.testedNotes}
                            </p>
                          )}
                          {drink.openQuestions && (
                            <p className="text-amber/80 text-xs leading-relaxed">
                              Open: {drink.openQuestions}
                            </p>
                          )}
                        </div>
                      )}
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
