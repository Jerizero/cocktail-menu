"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { DimensionalHeatmap } from "@/components/charts/DimensionalHeatmap";
import { DrinkIllustration } from "@/components/ui/DrinkIllustration";
import { drinks } from "@/data/drinks";
import { DIMENSION_STATS } from "@/lib/chart-data";
import { useDrinkNavigation } from "@/hooks/useDrinkNavigation";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const drinkById = (id: number) => drinks.find((d) => d.id === id);

export const DIMENSION_NARRATIVES = [
  {
    label: "Boozy",
    range: DIMENSION_STATS.boozy.rangeLabel,
    text: `From zero-proof Guarapo y Lima and Mabí Fresco at ${DIMENSION_STATS.boozy.min}/10 to spirit-forward Negroni and Tabaquero at ${DIMENSION_STATS.boozy.max}/10.`,
    drinkIds: [15, 14, 5, 10],
  },
  {
    label: "Refreshing",
    range: DIMENSION_STATS.refreshing.rangeLabel,
    text: `Chinola and Guarapo lead at ${DIMENSION_STATS.refreshing.max}/10 \u2014 bright, effortless pours. Heavy hitters like Habichuela and Malta score just ${DIMENSION_STATS.refreshing.min}.`,
    drinkIds: [2, 15, 9, 12],
  },
  {
    label: "Sweet",
    range: DIMENSION_STATS.sweet.rangeLabel,
    text: `Only Habichuela Dulce goes full sweet at ${DIMENSION_STATS.sweet.max}/10, while the driest builds sit at ${DIMENSION_STATS.sweet.min}/10. The menu leans balanced \u2014 over half the drinks score 5 or below.`,
    drinkIds: [9, 4, 5],
  },
  {
    label: "Dry",
    range: DIMENSION_STATS.dry.rangeLabel,
    text: `Negroni and Mab\u00ed Burbujas tie at ${DIMENSION_STATS.dry.max}/10 \u2014 gin and blanc vermouth alongside a bone-dry refresher. El Saz\u00f3n pushes to 6. Most drinks sit low (${DIMENSION_STATS.dry.min}/10) \u2014 the menu leans rich over parched.`,
    drinkIds: [5, 4, 8],
  },
  {
    label: "Bitter",
    range: DIMENSION_STATS.bitter.rangeLabel,
    text: `Negroni\u2019s Suze drives it to ${DIMENSION_STATS.bitter.max}/10. Cafecito\u2019s Cap Corse quinquina hits 7. Tabaquero\u2019s Cynar adds 5. Light drinks like Chinola and Pi\u00f1a Fantasma barely register, while Guarapo y Lima sits at ${DIMENSION_STATS.bitter.min}.`,
    drinkIds: [5, 7, 10, 11, 15],
  },
  {
    label: "Tart",
    range: DIMENSION_STATS.tart.rangeLabel,
    text: `Chinola\u2019s passion fruit hits ${DIMENSION_STATS.tart.max}/10. Tabaquero is the only drink at ${DIMENSION_STATS.tart.min} \u2014 no acid at all.`,
    drinkIds: [2, 10],
  },
  {
    label: "Weight",
    range: DIMENSION_STATS.weight.rangeLabel,
    text: `Clear split: Chinola, Mab\u00ED, Guarapo, and Mab\u00ED NA at ${DIMENSION_STATS.weight.min}/10 vs. Habichuela at ${DIMENSION_STATS.weight.max}/10. Menu spans the full body spectrum.`,
    drinkIds: [2, 4, 9],
  },
  {
    label: "Complexity",
    range: DIMENSION_STATS.complexity.rangeLabel,
    text: `Sue\u00F1o scores a perfect ${DIMENSION_STATS.complexity.max}/10 \u2014 milk clarification, oleo-tang, backloaded Licor 43. Guarapo y Lima keeps it simple at ${DIMENSION_STATS.complexity.min}.`,
    drinkIds: [1, 15],
  },
];

export const DimensionalSection = () => {
  const shouldReduceMotion = useReducedMotion();
  const { openDrinkModal } = useDrinkNavigation();
  const [activeDimension, setActiveDimension] = useState<number | null>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

  const handleSelectDimension = useCallback((index: number | null) => {
    setActiveDimension((prev) =>
      index === null || prev === index ? null : index,
    );
  }, []);

  const setStepRef = useCallback(
    (index: number) => (el: HTMLDivElement | null) => {
      stepRefs.current[index] = el;
    },
    [],
  );

  useEffect(() => {
    const observers: IntersectionObserver[] = [];

    stepRefs.current.forEach((ref, index) => {
      if (!ref) return;

      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              setActiveDimension(index);
            }
          });
        },
        { threshold: 0.6, rootMargin: "-20% 0px -20% 0px" },
      );

      observer.observe(ref);
      observers.push(observer);
    });

    return () => observers.forEach((o) => o.disconnect());
  }, []);

  return (
    <SectionWrapper id="dimensions" entrance="none" drift="left">
      <SectionHeading
        title="Dimensional Analysis"
        subtitle="Eight dimensions reveal how 15 drinks create a balanced menu"
      />

      {/* Desktop: side-by-side sticky layout */}
      <div className="hidden md:grid md:grid-cols-5 md:gap-12">
        {/* Narrative column (left, 40%) */}
        <div className="col-span-2 space-y-[30vh] pb-[30vh]">
          {DIMENSION_NARRATIVES.map((step, i) => (
            <motion.div
              key={step.label}
              ref={setStepRef(i)}
              initial={shouldReduceMotion ? {} : { opacity: 0.3 }}
              animate={
                shouldReduceMotion
                  ? {}
                  : { opacity: activeDimension === i ? 1 : 0.3 }
              }
              transition={{ duration: 0.3 }}
              className="pt-8"
            >
              <p className="font-serif text-xl text-amber font-semibold mb-1">
                {step.label}
                <span className="text-text-muted text-sm font-sans font-normal ml-2 tabular-nums">
                  ({step.range})
                </span>
              </p>
              <p className="text-text-secondary leading-relaxed">{step.text}</p>

              {/* Drink icon thumbnails */}
              <div className="flex flex-wrap gap-3 mt-3">
                {step.drinkIds.map((id) => {
                  const drink = drinkById(id);
                  if (!drink) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => openDrinkModal(drink.id)}
                      aria-label={`View ${drink.name}`}
                      className="group flex items-center gap-1.5 rounded-md px-1.5 py-1 -mx-1.5 -my-1 text-left transition-colors hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-1 cursor-pointer"
                    >
                      <DrinkIllustration visual={drink.visual} size="tiny" />
                      <span className="text-text-muted group-hover:text-amber-900 text-xs leading-tight max-w-[5.5rem] truncate min-w-0 transition-colors">
                        {drink.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Sticky chart column (right, 60%) */}
        <div className="col-span-3">
          <div className="sticky top-20">
            <DimensionalHeatmap
              activeDimension={activeDimension}
              onSelectDrink={openDrinkModal}
              onSelectDimension={handleSelectDimension}
            />
          </div>
        </div>
      </div>

      {/* Mobile: stacked layout (chart first, then narrative) */}
      <div className="md:hidden space-y-8">
        <DimensionalHeatmap
          activeDimension={activeDimension}
          onSelectDrink={openDrinkModal}
          onSelectDimension={handleSelectDimension}
        />

        <div className="space-y-6">
          {DIMENSION_NARRATIVES.map((step) => (
            <div
              key={step.label}
              className="border-t border-border/60 pt-4 first:border-t-0 first:pt-0"
            >
              <p className="font-serif text-lg text-amber font-semibold mb-1">
                {step.label}
                <span className="text-text-muted text-sm font-sans font-normal ml-2 tabular-nums">
                  ({step.range})
                </span>
              </p>
              <p className="text-text-secondary text-sm leading-relaxed">
                {step.text}
              </p>
            </div>
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
};
