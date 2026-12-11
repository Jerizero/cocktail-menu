"use client";

import { useState, forwardRef } from "react";
import { motion, AnimatePresence, useIsPresent, type Variants } from "framer-motion";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { DRMap, RegionSelector } from "@/components/ui/DRMap";
import { DrinkIllustration } from "@/components/ui/DrinkIllustration";
import { regions } from "@/data/regions";
import { drinks } from "@/data/drinks";
import type { Region } from "@/data/types";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useDrinkNavigation } from "@/hooks/useDrinkNavigation";

const ENTER_TRANSITION = { duration: 0.14, ease: [0.22, 1, 0.36, 1] as const };
const EXIT_TRANSITION = { duration: 0.08, ease: [0.4, 0, 1, 1] as const };
const REDUCED_TRANSITION = { duration: 0 };

const regionDetailVariants: Variants = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0, transition: ENTER_TRANSITION },
  exit: { opacity: 0, x: -16, transition: EXIT_TRANSITION },
};

const defaultDetailVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: ENTER_TRANSITION },
  exit: { opacity: 0, transition: EXIT_TRANSITION },
};

const reducedDetailVariants: Variants = {
  initial: { opacity: 1, x: 0 },
  animate: { opacity: 1, x: 0, transition: REDUCED_TRANSITION },
  exit: { opacity: 0, x: 0, transition: REDUCED_TRANSITION },
};

const RegionDetail = forwardRef<HTMLDivElement, { regionId: Region }>(
  ({ regionId }, ref) => {
    const shouldReduceMotion = useReducedMotion();
    const isPresent = useIsPresent();
    const { openDrinkModal } = useDrinkNavigation();
    const region = regions.find(r => r.id === regionId)!;
    const drink = drinks.find(d => d.id === region.drinkId)!;

    return (
      <motion.div
        ref={ref}
        aria-hidden={!isPresent || undefined}
        variants={shouldReduceMotion ? reducedDetailVariants : regionDetailVariants}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={shouldReduceMotion ? REDUCED_TRANSITION : undefined}
        className={`space-y-5 ${isPresent ? "relative z-10" : "z-0 pointer-events-none"}`}
      >
        <div className="flex items-start gap-4">
          <DrinkIllustration visual={drink.visual} size="card" className="shrink-0" />
          <div>
            <h3 className="font-serif text-2xl md:text-3xl text-text-primary mb-1">
              {region.name}
            </h3>
            <button
              type="button"
              onClick={() => openDrinkModal(drink.id)}
              className="text-amber font-semibold hover:text-amber-700 transition-colors cursor-pointer"
            >
              {drink.name} →
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-text-muted text-xs uppercase tracking-wider mb-1">Connection</p>
            <p className="text-text-secondary leading-relaxed">{region.connection}</p>
          </div>
          <div>
            <p className="text-text-muted text-xs uppercase tracking-wider mb-1">Key Ingredient</p>
            <p className="text-text-primary font-medium">{region.keyIngredient}</p>
          </div>
          <div className="pt-3 border-t border-border">
            <p className="text-text-secondary text-sm leading-relaxed">{region.about}</p>
          </div>
        </div>
      </motion.div>
    );
  }
);

RegionDetail.displayName = "RegionDetail";

// Default view when no region is selected
const DefaultDetail = forwardRef<HTMLDivElement>((_, ref) => {
  const shouldReduceMotion = useReducedMotion();
  const isPresent = useIsPresent();

  return (
    <motion.div
      ref={ref}
      aria-hidden={!isPresent || undefined}
      variants={shouldReduceMotion ? reducedDetailVariants : defaultDetailVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={shouldReduceMotion ? REDUCED_TRANSITION : undefined}
      className={`flex flex-col items-center justify-center h-full text-center py-8 ${
        isPresent ? "relative z-10" : "z-0 pointer-events-none"
      }`}
    >
      <p className="text-text-muted text-sm mb-2">Click a region to explore</p>
      <p className="text-text-secondary text-sm max-w-xs">
        Two Dominican regions, two cocktails, two stories of family heritage.
      </p>
    </motion.div>
  );
});

DefaultDetail.displayName = "DefaultDetail";

export const RegionalSection = () => {
  const [activeRegion, setActiveRegion] = useState<Region | null>(null);

  return (
    <SectionWrapper id="roots" variant="full-bleed" padding="xl" entrance="none" bg="bg-gradient-to-b from-transparent via-cream-dark/30 to-transparent">
      {/* Decorative topographic lines */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-[0.04]" aria-hidden="true">
        <svg className="w-full h-full" viewBox="0 0 800 400" preserveAspectRatio="xMidYMid slice" fill="none">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <path
              key={i}
              d={`M0,${80 + i * 50} C200,${60 + i * 50 + (i % 2 === 0 ? 30 : -20)} 400,${90 + i * 50 + (i % 2 === 0 ? -20 : 30)} 600,${75 + i * 50} C700,${70 + i * 50 + (i % 2 === 0 ? 15 : -15)} 800,${85 + i * 50}`}
              stroke="#6E3A12"
              strokeWidth="1"
            />
          ))}
        </svg>
      </div>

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
        <div className="relative min-h-[320px]">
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
      <div className="relative md:hidden mt-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {activeRegion && (
            <RegionDetail key={activeRegion} regionId={activeRegion} />
          )}
        </AnimatePresence>
      </div>
    </SectionWrapper>
  );
};
