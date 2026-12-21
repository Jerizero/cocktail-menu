"use client";

import { useState, forwardRef } from "react";
import { AnimatePresence, type Variants } from "framer-motion";
import { ArrowRight } from "@/components/ui/Icons";
import { PopLayoutPanel, POP_ENTER_EASE_SMOOTH, POP_EXIT } from "@/components/ui/PopLayoutPanel";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Subheading } from "@/components/ui/Subheading";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { DRMap, RegionSelector } from "@/components/ui/DRMap";
import { DrinkIllustration } from "@/components/ui/DrinkIllustration";
import { regions } from "@/data/regions";
import { drinks } from "@/data/drinks";
import type { Region } from "@/data/types";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useDrinkNavigation } from "@/hooks/useDrinkNavigation";

const regionDetailVariants: Variants = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0, transition: POP_ENTER_EASE_SMOOTH },
  exit: { opacity: 0, x: -16, transition: POP_EXIT },
};

const defaultDetailVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: POP_ENTER_EASE_SMOOTH },
  exit: { opacity: 0, transition: POP_EXIT },
};

const RegionDetail = forwardRef<HTMLDivElement, { regionId: Region }>(function RegionDetail({ regionId }, ref) {
  const shouldReduceMotion = useReducedMotion();
  const { openDrinkModal } = useDrinkNavigation();
  const region = regions.find(r => r.id === regionId)!;
  const drink = drinks.find(d => d.id === region.drinkId)!;

  return (
    <PopLayoutPanel
      ref={ref}
      variants={regionDetailVariants}
      shouldReduceMotion={shouldReduceMotion}
      className="space-y-5"
    >
      <div className="flex items-start gap-4">
        <DrinkIllustration visual={drink.visual} size="card" className="shrink-0" />
        <div>
          <Subheading tier="section" className="mb-1">{region.name}</Subheading>
          <button
            type="button"
            onClick={() => openDrinkModal(drink.id)}
            className="inline-flex items-center gap-1.5 text-amber font-semibold hover:text-amber-700 transition-colors cursor-pointer"
          >
            <span>{drink.name}</span>
            <ArrowRight className="w-4 h-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <Eyebrow as="p" className="mb-1">Connection</Eyebrow>
          <p className="text-text-secondary leading-relaxed">{region.connection}</p>
        </div>
        <div>
          <Eyebrow as="p" className="mb-1">Key Ingredient</Eyebrow>
          <p className="text-text-primary font-medium">{region.keyIngredient}</p>
        </div>
        <div className="pt-3 border-t border-border">
          <p className="text-text-secondary text-sm leading-relaxed">{region.about}</p>
        </div>
      </div>
    </PopLayoutPanel>
  );
});

// Default view when no region is selected
const DefaultDetail = forwardRef<HTMLDivElement>(function DefaultDetail(_, ref) {
  const shouldReduceMotion = useReducedMotion();
  return (
    <PopLayoutPanel
      ref={ref}
      variants={defaultDetailVariants}
      shouldReduceMotion={shouldReduceMotion}
      className="flex flex-col items-center justify-center h-full text-center py-8"
    >
      <p className="text-text-muted text-sm mb-2">Click a region to explore</p>
      <p className="text-text-secondary text-sm max-w-xs">
        Two Dominican regions, two cocktails, two stories of family heritage.
      </p>
    </PopLayoutPanel>
  );
});

export const RegionalSection = () => {
  const [activeRegion, setActiveRegion] = useState<Region | null>(null);

  return (
    <SectionWrapper id="roots" variant="full-bleed" padding="feature" entrance="none" bg="border-b border-border">
      <SectionHeading
        title="Our Roots"
        subtitle="Two Dominican regions, two cocktails, two stories"
      />

      {/* Mobile: card-based selector */}
      <RegionSelector activeRegion={activeRegion} onSelectRegion={setActiveRegion} />

      {/* Desktop: map + detail panel */}
      <div className="hidden md:grid md:grid-cols-[55%_45%] gap-8 items-start mt-8">
        {/* Map */}
        <div className="flex items-center justify-center">
          <DRMap activeRegion={activeRegion} onSelectRegion={setActiveRegion} />
        </div>

        {/* Detail panel */}
        <div className="relative min-h-[320px]" aria-live="polite" aria-atomic="true">
          <AnimatePresence mode="popLayout" initial={false}>
            {activeRegion ? (
              <RegionDetail key={activeRegion} regionId={activeRegion} />
            ) : (
              <DefaultDetail key="default" />
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mobile: detail panel */}
      <div className="relative md:hidden mt-4" aria-live="polite" aria-atomic="true">
        <AnimatePresence mode="popLayout" initial={false}>
          {activeRegion && (
            <RegionDetail key={activeRegion} regionId={activeRegion} />
          )}
        </AnimatePresence>
      </div>
    </SectionWrapper>
  );
};
