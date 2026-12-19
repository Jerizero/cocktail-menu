"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { motion, useIsPresent } from "framer-motion";
import { PopLayoutPanel, PopLayoutPresence, POP_ENTER_EASE_SMOOTH, POP_EXIT, POP_REDUCED } from "./PopLayoutPanel";
import type { Drink } from "@/data/types";
import { DrinkRadar } from "@/components/charts/DrinkRadar";
import { DrinkIllustration } from "./DrinkIllustration";
import { StatusBadge } from "./StatusBadge";
import { SPIRIT_COLORS, CATEGORY_COLORS } from "@/lib/colors";
import { useScrollLock } from "@/hooks/useScrollLock";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { useIsMobile } from "@/hooks/useIsMobile";

interface Props {
  drink: Drink;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  currentIndex?: number;
  totalCount?: number;
}

const SLIDE_VARIANTS = {
  enter: (direction: number) => ({
    x: direction === 0 ? 0 : direction > 0 ? 48 : -48,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
    transition: POP_ENTER_EASE_SMOOTH,
  },
  exit: (direction: number) => ({
    x: direction === 0 ? 0 : direction < 0 ? 48 : -48,
    opacity: 0,
    transition: POP_EXIT,
  }),
};

export const DrinkModal = ({
  drink,
  onClose,
  onPrev,
  onNext,
  hasPrev,
  hasNext,
  currentIndex,
  totalCount,
}: Props) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const isPresent = useIsPresent();
  const shouldReduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const [direction, setDirection] = useState(0);
  const [hasSwitchedDrink, setHasSwitchedDrink] = useState(false);
  const [initialDrinkId] = useState(drink.id);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  useScrollLock(true);

  const spiritColor =
    SPIRIT_COLORS[drink.spirits[0]] || CATEGORY_COLORS[drink.category];

  useDialogFocus({
    containerRef: dialogRef,
    initialFocusRef: closeButtonRef,
    activeKey: `${drink.id}-${Boolean(hasPrev)}-${Boolean(hasNext)}-${isMobile}`,
  });

  // Reset card scroll position when switching drinks
  useEffect(() => {
    if (cardRef.current) {
      cardRef.current.scrollTop = 0;
    }
  }, [drink.id]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isPresent) return;
      if (e.key === "Escape") onClose();
      const dialog = dialogRef.current;
      if (!dialog || !dialog.contains(document.activeElement)) return;
      if (e.key === "ArrowLeft" && hasPrev && onPrev) {
        setDirection(-1);
        setHasSwitchedDrink(true);
        onPrev();
      }
      if (e.key === "ArrowRight" && hasNext && onNext) {
        setDirection(1);
        setHasSwitchedDrink(true);
        onNext();
      }
    },
    [isPresent, onClose, onPrev, onNext, hasPrev, hasNext]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  const handlePrev = () => {
    if (hasPrev && onPrev) {
      setDirection(-1);
      setHasSwitchedDrink(true);
      onPrev();
    }
  };

  const handleNext = () => {
    if (hasNext && onNext) {
      setDirection(1);
      setHasSwitchedDrink(true);
      onNext();
    }
  };

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!isPresent || !touchStartRef.current) return;
      const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
      const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
      touchStartRef.current = null;

      // Only trigger if horizontal swipe > 50px and more horizontal than vertical
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0 && hasNext && onNext) {
          setDirection(1);
          setHasSwitchedDrink(true);
          onNext();
        } else if (dx > 0 && hasPrev && onPrev) {
          setDirection(-1);
          setHasSwitchedDrink(true);
          onPrev();
        }
      }
    },
    [isPresent, hasPrev, hasNext, onPrev, onNext]
  );

  const liveAnnouncement =
    hasSwitchedDrink || drink.id !== initialDrinkId ? drink.name : "";

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={drink.name}
      inert={!isPresent}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={shouldReduceMotion ? POP_REDUCED : { duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-center justify-center"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Backdrop */}
      <div
        data-testid="drink-modal-backdrop"
        aria-hidden="true"
        onClick={onClose}
        className="absolute inset-0 bg-text-primary/60 backdrop-blur-md"
      />

      {/* Screen reader announcement when switching drinks */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>

      {/* Navigation arrows — desktop only; mobile uses sticky bottom nav bar + swipe */}
      {!isMobile && hasPrev && onPrev && (
        <button
          type="button"
          onClick={handlePrev}
          className="hidden md:block absolute left-8 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-cream/80 backdrop-blur-sm border border-border/50 text-text-secondary hover:text-text-primary hover:bg-cream transition-all duration-200 shadow-lg"
          aria-label="Previous drink"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M12 4l-6 6 6 6" />
          </svg>
        </button>
      )}
      {!isMobile && hasNext && onNext && (
        <button
          type="button"
          onClick={handleNext}
          className="hidden md:block absolute right-8 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-cream/80 backdrop-blur-sm border border-border/50 text-text-secondary hover:text-text-primary hover:bg-cream transition-all duration-200 shadow-lg"
          aria-label="Next drink"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M8 4l6 6-6 6" />
          </svg>
        </button>
      )}

      {/* Persistent modal card shell */}
      <div
        ref={cardRef}
        data-testid="drink-modal-card"
        className="relative z-20 bg-cream border border-border/30 rounded-2xl max-w-3xl w-full mx-3 sm:mx-4 max-h-[90vh] overflow-y-auto overflow-x-hidden shadow-2xl pb-[env(safe-area-inset-bottom)]"
        style={{ touchAction: "pan-y" }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Close button — stays mounted across drink transitions */}
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-2.5 sm:p-2 text-text-muted hover:text-text-primary transition-colors duration-200 rounded-full hover:bg-cream-dark focus:outline-none focus:ring-2 focus:ring-amber/40"
          aria-label="Close"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 4l12 12M4 16L16 4" />
          </svg>
        </button>

        {/* Modal — editorial slideshow content */}
        <PopLayoutPresence custom={direction}>
          <PopLayoutPanel
            key={drink.id}
            custom={direction}
            variants={SLIDE_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
            shouldReduceMotion={shouldReduceMotion}
          >

          {/* Hero area — large illustration + identity */}
          <div
            className="relative flex flex-col md:flex-row items-center gap-4 md:gap-10 p-5 sm:p-8 md:p-12 pb-4 sm:pb-6"
            style={{ background: `linear-gradient(135deg, ${drink.visual.liquidColor}08 0%, ${drink.visual.liquidColor}04 100%)` }}
          >
            {/* Decorative ring behind illustration */}
            <div className="relative shrink-0">
              <div
                className="absolute inset-0 -m-4 rounded-full opacity-10"
                style={{ border: `2px solid ${drink.visual.liquidColor}` }}
              />
              <div className="hidden md:block">
                <DrinkIllustration visual={drink.visual} size="modal" />
              </div>
              <div className="block md:hidden">
                <DrinkIllustration visual={drink.visual} size="card" />
              </div>
            </div>

            <div className="text-center md:text-left flex-1">
              <div className="flex items-center justify-center md:justify-start gap-3 mb-3">
                <span className="text-sm font-medium tabular-nums" style={{ color: spiritColor }}>
                  #{drink.id}
                </span>
                <StatusBadge status={drink.status} />
                {drink.region && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-amber font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber" />
                    {drink.region === "samana" ? "Samaná" : "Tenares"} Homage
                  </span>
                )}
              </div>
              <h2 className="font-serif text-3xl md:text-4xl text-text-primary mb-2 leading-tight">
                {drink.name}
              </h2>
              <p className="text-text-muted text-lg">{drink.subtitle}</p>

              {drink.story && (
                <p className="text-sm text-text-secondary/80 italic mt-3 max-w-md leading-relaxed">
                  {drink.story}
                </p>
              )}

              {/* Service style + glass */}
              <div
                data-testid="drink-modal-service-metadata"
                className="flex flex-wrap items-center justify-center md:justify-start gap-x-4 gap-y-2 mt-4 text-sm text-text-secondary"
              >
                <span className="capitalize whitespace-nowrap">{drink.serviceStyle.replace(/-/g, ' ')}</span>
                <span aria-hidden="true" className="h-3.5 w-px bg-border shrink-0" />
                <span className="capitalize whitespace-nowrap">{drink.visual.glassType.replace(/-/g, ' ')} glass</span>
                {drink.visual.garnish && (
                  <>
                    <span aria-hidden="true" className="hidden sm:block h-3.5 w-px bg-border shrink-0" />
                    <span className="text-text-muted text-xs">{drink.visual.garnish}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Content — two-column editorial layout */}
          <div className="p-5 sm:p-8 md:p-12 pt-6 space-y-8">
            <div className="grid md:grid-cols-[1fr_auto] gap-10">
              {/* Left: recipe breakdown */}
              <div className="space-y-6">
                {/* Base */}
                <div>
                  <h4 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                    Base
                  </h4>
                  <p className="text-text-primary font-medium">{drink.base}</p>
                </div>

                {/* Ingredients */}
                {drink.ingredients && drink.ingredients.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                      Ingredients
                    </h4>
                    <ul className="space-y-1">
                      {drink.ingredients.map((ing) => (
                        <li key={ing} className="text-sm text-text-secondary flex items-start gap-2">
                          <span className="w-1 h-1 rounded-full bg-amber/50 mt-2 shrink-0" />
                          {ing}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Modifiers */}
                <div>
                  <h4 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                    Modifiers
                  </h4>
                  <ul className="space-y-1">
                    {drink.modifiers.map((m) => (
                      <li key={m} className="text-sm text-text-secondary flex items-start gap-2">
                        <span className="w-1 h-1 rounded-full bg-amber/50 mt-2 shrink-0" />
                        {m}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Technique */}
                <div>
                  <h4 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                    Technique
                  </h4>
                  <p className="text-sm text-text-primary leading-relaxed">{drink.technique}</p>
                </div>

                {drink.batchSpecs && (
                  <div className="bg-cream-dark/60 rounded-lg p-4">
                    <h4 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                      Batch Specs
                    </h4>
                    <p className="text-xs text-text-secondary leading-relaxed font-mono">
                      {drink.batchSpecs}
                    </p>
                  </div>
                )}
              </div>

              {/* Right: radar chart */}
              <div className="flex flex-col items-center justify-start">
                <DrinkRadar
                  dimensions={drink.dimensions}
                  color={spiritColor}
                  animate={true}
                />
              </div>
            </div>

            {/* Instructions */}
            {drink.instructions && drink.instructions.length > 0 && (
              <div className="border-t border-border/50 pt-6">
                <h4 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-3">
                  Instructions
                </h4>
                <ol className="space-y-2.5">
                  {drink.instructions.map((step, i) => (
                    <li
                      key={i}
                      className="text-sm text-text-secondary leading-relaxed flex items-start gap-3"
                    >
                      <span
                        aria-hidden="true"
                        className="text-xs font-semibold tabular-nums text-amber mt-0.5 shrink-0 w-4 text-right"
                      >
                        {i + 1}.
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Notes */}
            {drink.notes.length > 0 && (
              <div className="border-t border-border/50 pt-6">
                <h4 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-3">
                  Notes
                </h4>
                <ul className="space-y-2">
                  {drink.notes.map((note, i) => (
                    <li
                      key={i}
                      className="text-sm text-text-secondary pl-4 relative before:content-[''] before:absolute before:left-0 before:top-2 before:w-1.5 before:h-1.5 before:rounded-full before:bg-border"
                    >
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Status cards */}
            <div className="flex flex-col sm:flex-row gap-4">
              {drink.testedNotes && (
                <div className="flex-1 bg-forest/5 border border-forest/20 rounded-xl p-5">
                  <h4 className="text-xs font-semibold text-forest uppercase tracking-[0.15em] mb-2">
                    Tasting Notes
                  </h4>
                  <p className="text-sm text-text-secondary leading-relaxed">{drink.testedNotes}</p>
                </div>
              )}

              {drink.openQuestions && (
                <div className="flex-1 bg-amber/5 border border-amber/20 rounded-xl p-5">
                  <h4 className="text-xs font-semibold text-amber uppercase tracking-[0.15em] mb-2">
                    Open Questions
                  </h4>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {drink.openQuestions}
                  </p>
                </div>
              )}
            </div>

            {drink.regionNote && (
              <div className="bg-cream-dark rounded-xl p-5 border border-border/30">
                <h4 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                  Regional Connection
                </h4>
                <p className="text-sm text-text-secondary leading-relaxed">{drink.regionNote}</p>
              </div>
            )}

            {/* Navigation hint */}
            {(hasPrev || hasNext) && (
              <>
                <p className="hidden md:block text-center text-text-muted text-xs pt-2">
                  Use <kbd className="px-1.5 py-0.5 bg-cream-dark rounded text-[10px] font-mono">←</kbd> <kbd className="px-1.5 py-0.5 bg-cream-dark rounded text-[10px] font-mono">→</kbd> to browse drinks
                </p>
                <p className="block md:hidden text-center text-text-muted text-xs pt-2">
                  Swipe to browse
                </p>
              </>
            )}
          </div>
          </PopLayoutPanel>
        </PopLayoutPresence>

        {/* Mobile sticky navigation bar */}
        {isMobile && (hasPrev || hasNext) && (
          <div
            data-testid="drink-modal-mobile-nav"
            className="md:hidden sticky bottom-0 z-20 bg-cream/95 backdrop-blur-sm border-t border-border/60 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-2"
          >
            <button
              type="button"
              onClick={handlePrev}
              disabled={!hasPrev || !onPrev}
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-text-primary hover:bg-cream-dark disabled:opacity-40 disabled:pointer-events-none transition-colors"
              aria-label="Previous drink"
            >
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 4l-6 6 6 6" />
              </svg>
              <span>Previous</span>
            </button>
            {typeof currentIndex === "number" &&
              currentIndex >= 0 &&
              typeof totalCount === "number" &&
              totalCount > 0 && (
                <span className="text-xs font-medium text-text-muted tabular-nums">
                  {currentIndex + 1} / {totalCount}
                </span>
              )}
            <button
              type="button"
              onClick={handleNext}
              disabled={!hasNext || !onNext}
              className="min-h-[44px] px-3 inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-text-primary hover:bg-cream-dark disabled:opacity-40 disabled:pointer-events-none transition-colors"
              aria-label="Next drink"
            >
              <span>Next</span>
              <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M8 4l6 6-6 6" />
              </svg>
            </button>
          </div>
        )}
      </div>
    </motion.div>
  );
};
