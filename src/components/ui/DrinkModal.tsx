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

interface Props {
  drink: Drink;
  onClose: () => void;
  onRestoreFocus?: (modalNode?: HTMLElement | null) => void;
  onPrev?: () => void;
  onNext?: () => void;
  hasPrev?: boolean;
  hasNext?: boolean;
  currentIndex?: number;
  totalCount?: number;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const isElementVisible = (el: HTMLElement, root: HTMLElement): boolean => {
  let current: HTMLElement | null = el;
  while (current && current !== root.parentElement) {
    if (current.hasAttribute("hidden") || current.getAttribute("aria-hidden") === "true") {
      return false;
    }
    const style = window.getComputedStyle(current);
    if (style.display === "none" || style.visibility === "hidden") {
      return false;
    }
    current = current.parentElement;
  }
  if (root.getClientRects().length > 0 && el.getClientRects().length === 0) {
    return false;
  }
  return true;
};

const getVisibleFocusableElements = (container: HTMLElement): HTMLElement[] =>
  Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) =>
    isElementVisible(el, container)
  );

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

export const DrinkModal = ({ drink, onClose, onRestoreFocus, onPrev, onNext, hasPrev, hasNext, currentIndex, totalCount }: Props) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const liveRegionRef = useRef<HTMLDivElement>(null);
  const prevDrinkIdRef = useRef<number>(drink.id);
  const drinkIdRef = useRef<number>(drink.id);
  const isPresent = useIsPresent();
  const isPresentRef = useRef(isPresent);
  const onRestoreFocusRef = useRef(onRestoreFocus);
  const shouldReduceMotion = useReducedMotion();
  const [direction, setDirection] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  useScrollLock(true);

  useEffect(() => {
    drinkIdRef.current = drink.id;
  }, [drink.id]);

  useEffect(() => {
    isPresentRef.current = isPresent;
  }, [isPresent]);

  useEffect(() => {
    onRestoreFocusRef.current = onRestoreFocus;
  }, [onRestoreFocus]);

  const spiritColor =
    SPIRIT_COLORS[drink.spirits[0]] || CATEGORY_COLORS[drink.category];

  const canPrev = Boolean(hasPrev && onPrev);
  const canNext = Boolean(hasNext && onNext);
  const hasNav = canPrev || canNext;
  const hasPosition = currentIndex !== undefined && totalCount !== undefined && currentIndex >= 0 && totalCount > 0;

  // Dynamic Tab focus trap and focus restoration on unmount
  useEffect(() => {
    const modalNode = modalRef.current;
    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const currentModal = modalRef.current;
      if (!currentModal) return;

      const active = document.activeElement as HTMLElement | null;
      if (active && active !== document.body && active !== document.documentElement && !currentModal.contains(active)) return;

      const focusables = getVisibleFocusableElements(currentModal);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const activeIndex = active ? focusables.indexOf(active) : -1;

      if (activeIndex === -1) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleTab);
    return () => {
      document.removeEventListener("keydown", handleTab);
      onRestoreFocusRef.current?.(modalNode);
    };
  }, []);

  // Focus Close on initial mount and whenever an exiting modal is reopened
  useEffect(() => {
    if (!isPresent) return;
    const modal = modalRef.current;
    if (!modal) return;
    prevDrinkIdRef.current = drinkIdRef.current;
    (closeButtonRef.current ?? getVisibleFocusableElements(modal)[0])?.focus();
  }, [isPresent]);

  // On drink change: announce new drink, reset scroll position, and preserve/recover focus
  useEffect(() => {
    if (!isPresent || prevDrinkIdRef.current === drink.id) return;
    prevDrinkIdRef.current = drink.id;

    const positionLabel = hasPosition ? `, ${(currentIndex ?? 0) + 1} of ${totalCount}` : "";
    if (liveRegionRef.current) {
      liveRegionRef.current.textContent = `${drink.name}${positionLabel}`;
    }

    if (scrollBodyRef.current) {
      scrollBodyRef.current.scrollTop = 0;
    }

    const modal = modalRef.current;
    if (!modal) return;

    const active = document.activeElement as HTMLElement | null;
    const isActiveValid =
      active !== null &&
      modal.contains(active) &&
      !(active instanceof HTMLButtonElement && active.disabled) &&
      isElementVisible(active, modal);

    if (!isActiveValid) {
      const visibleNavButton = getVisibleFocusableElements(modal).find(
        (el) => el !== closeButtonRef.current && el !== scrollBodyRef.current
      );
      (visibleNavButton ?? closeButtonRef.current)?.focus();
    }
  }, [isPresent, drink.id, drink.name, hasPosition, currentIndex, totalCount, canPrev, canNext]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!isPresentRef.current) return;
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && canPrev && onPrev) {
        setDirection(-1);
        onPrev();
      }
      if (e.key === "ArrowRight" && canNext && onNext) {
        setDirection(1);
        onNext();
      }
    },
    [onClose, onPrev, onNext, canPrev, canNext]
  );

  useEffect(() => {
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [handleKeyDown]);

  const handlePrev = () => {
    if (!isPresentRef.current) return;
    if (canPrev && onPrev) {
      setDirection(-1);
      onPrev();
    }
  };

  const handleNext = () => {
    if (!isPresentRef.current) return;
    if (canNext && onNext) {
      setDirection(1);
      onNext();
    }
  };

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!isPresentRef.current) return;
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!isPresentRef.current || !touchStartRef.current) return;
      const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
      const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
      touchStartRef.current = null;

      // Only trigger if horizontal swipe > 50px and more horizontal than vertical
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        if (dx < 0 && canNext && onNext) {
          setDirection(1);
          onNext();
        } else if (dx > 0 && canPrev && onPrev) {
          setDirection(-1);
          onPrev();
        }
      }
    },
    [canPrev, canNext, onPrev, onNext]
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={shouldReduceMotion ? POP_REDUCED : { duration: 0.2 }}
      inert={!isPresent}
      className={`fixed inset-0 z-50 flex items-center justify-center ${
        isPresent ? "" : "pointer-events-none"
      }`}
    >
      {/* Backdrop */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-text-primary/60 backdrop-blur-md"
        onClick={() => {
          if (isPresentRef.current) onClose();
        }}
      />

      {/* Outer dialog wrapper — keeps Close, recipe body, mobile nav bar, and desktop side arrows inside dialog tree */}
      <div
        ref={modalRef}
        role={isPresent ? "dialog" : undefined}
        aria-modal={isPresent ? "true" : undefined}
        aria-label={isPresent ? drink.name : undefined}
        aria-hidden={!isPresent || undefined}
        className="relative z-20 flex items-center justify-center w-full h-full pointer-events-none"
      >
        {/* Screen reader announcement on drink change */}
        <div ref={liveRegionRef} className="sr-only" aria-live="polite" aria-atomic="true" />

        {/* Modal — editorial slideshow card */}
        <div className="pointer-events-auto relative bg-cream border border-border/30 rounded-2xl max-w-3xl w-full mx-3 sm:mx-4 max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
          {/* Close button */}
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 z-20 p-2.5 sm:p-2 text-text-muted hover:text-text-primary transition-colors duration-200 rounded-full bg-cream/80 backdrop-blur-sm border border-border/40 hover:bg-cream-dark focus:outline-none focus:ring-2 focus:ring-amber/40"
            aria-label="Close"
          >
            <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 4l12 12M4 16L16 4" />
            </svg>
          </button>

          {/* Scrollable recipe container */}
          <div
            ref={scrollBodyRef}
            tabIndex={0}
            role="region"
            aria-label={`${drink.name} recipe details`}
            className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber/40 ${
              hasNav
                ? "md:pb-[env(safe-area-inset-bottom)]"
                : "pb-[env(safe-area-inset-bottom)]"
            }`}
            style={{ touchAction: "pan-y" }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <PopLayoutPresence custom={direction} className="w-full">
              <PopLayoutPanel
                key={drink.id}
                custom={direction}
                variants={SLIDE_VARIANTS}
                initial="enter"
                animate="center"
                exit="exit"
                shouldReduceMotion={shouldReduceMotion}
                className="w-full"
              >
                {/* Hero area — large illustration + identity */}
                <div
                  className="relative flex flex-col md:flex-row items-center gap-4 md:gap-10 p-5 sm:p-8 md:p-12 pb-4 sm:pb-6"
                  style={{
                    background: `linear-gradient(135deg, ${drink.visual.liquidColor}08 0%, ${drink.visual.liquidColor}04 100%)`,
                  }}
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
                      <span className="capitalize whitespace-nowrap">{drink.serviceStyle.replace(/-/g, " ")}</span>
                      <span aria-hidden="true" className="h-3.5 w-px bg-border shrink-0" />
                      <span className="capitalize whitespace-nowrap">{drink.visual.glassType.replace(/-/g, " ")} glass</span>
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
                        <h3 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                          Base
                        </h3>
                        <p className="text-text-primary font-medium">{drink.base}</p>
                      </div>

                      {/* Ingredients */}
                      {drink.ingredients && drink.ingredients.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                            Ingredients
                          </h3>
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
                        <h3 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                          Modifiers
                        </h3>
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
                        <h3 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                          Technique
                        </h3>
                        <p className="text-sm text-text-primary leading-relaxed">{drink.technique}</p>
                      </div>

                      {drink.batchSpecs && (
                        <div className="bg-cream-dark/60 rounded-lg p-4">
                          <h3 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                            Batch Specs
                          </h3>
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
                      <h3 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-3">
                        Instructions
                      </h3>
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
                      <h3 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-3">
                        Notes
                      </h3>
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
                        <h3 className="text-xs font-semibold text-forest uppercase tracking-[0.15em] mb-2">
                          Tasting Notes
                        </h3>
                        <p className="text-sm text-text-secondary leading-relaxed">{drink.testedNotes}</p>
                      </div>
                    )}

                    {drink.openQuestions && (
                      <div className="flex-1 bg-amber/5 border border-amber/20 rounded-xl p-5">
                        <h3 className="text-xs font-semibold text-amber uppercase tracking-[0.15em] mb-2">
                          Open Questions
                        </h3>
                        <p className="text-sm text-text-secondary leading-relaxed">
                          {drink.openQuestions}
                        </p>
                      </div>
                    )}
                  </div>

                  {drink.regionNote && (
                    <div className="bg-cream-dark rounded-xl p-5 border border-border/30">
                      <h3 className="text-xs font-semibold text-text-muted uppercase tracking-[0.15em] mb-2">
                        Regional Connection
                      </h3>
                      <p className="text-sm text-text-secondary leading-relaxed">{drink.regionNote}</p>
                    </div>
                  )}

                  {/* Desktop keyboard hint */}
                  {hasNav && (
                    <p className="hidden md:block text-center text-text-muted text-xs pt-2">
                      Use <kbd className="px-1.5 py-0.5 bg-cream-dark rounded text-[10px] font-mono">←</kbd>{" "}
                      <kbd className="px-1.5 py-0.5 bg-cream-dark rounded text-[10px] font-mono">→</kbd> to browse drinks
                    </p>
                  )}
                </div>
              </PopLayoutPanel>
            </PopLayoutPresence>
          </div>
          {/* Sticky mobile bottom navigation bar (< 768px) */}
          {hasNav && (
            <footer className="md:hidden shrink-0 bg-cream border-t border-border/60 px-3 sm:px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handlePrev}
                disabled={!canPrev}
                aria-label="Previous drink"
                className="min-h-[44px] min-w-[44px] px-3.5 sm:px-4 py-2 rounded-full border border-border bg-white/80 text-text-primary text-sm font-medium inline-flex items-center justify-center gap-1.5 shadow-sm hover:bg-cream-dark active:scale-[0.97] transition-all focus:outline-none focus:ring-2 focus:ring-amber/40 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-text-secondary shrink-0">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
                <span>Previous</span>
              </button>

              {hasPosition && (
                <span
                  aria-label={`Drink ${(currentIndex ?? 0) + 1} of ${totalCount}`}
                  className="text-sm font-medium text-text-secondary tabular-nums tracking-wide select-none px-1"
                >
                  {(currentIndex ?? 0) + 1} / {totalCount}
                </span>
              )}

              <button
                type="button"
                onClick={handleNext}
                disabled={!canNext}
                aria-label="Next drink"
                className="min-h-[44px] min-w-[44px] px-3.5 sm:px-4 py-2 rounded-full border border-border bg-white/80 text-text-primary text-sm font-medium inline-flex items-center justify-center gap-1.5 shadow-sm hover:bg-cream-dark active:scale-[0.97] transition-all focus:outline-none focus:ring-2 focus:ring-amber/40 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span>Next</span>
                <svg aria-hidden="true" focusable="false" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-text-secondary shrink-0">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </footer>
          )}
        </div>

        {/* Desktop navigation arrows (>= 768px) — inside dialog wrapper, after card in DOM order */}
        {canPrev && (
          <button
            type="button"
            onClick={handlePrev}
            className="pointer-events-auto hidden md:flex items-center justify-center absolute left-8 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-cream/80 backdrop-blur-sm border border-border/50 text-text-secondary hover:text-text-primary hover:bg-cream transition-all duration-200 shadow-lg focus:outline-none focus:ring-2 focus:ring-amber/40"
            aria-label="Previous drink"
          >
            <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M12 4l-6 6 6 6" />
            </svg>
          </button>
        )}
        {canNext && (
          <button
            type="button"
            onClick={handleNext}
            className="pointer-events-auto hidden md:flex items-center justify-center absolute right-8 top-1/2 -translate-y-1/2 z-30 p-3 rounded-full bg-cream/80 backdrop-blur-sm border border-border/50 text-text-secondary hover:text-text-primary hover:bg-cream transition-all duration-200 shadow-lg focus:outline-none focus:ring-2 focus:ring-amber/40"
            aria-label="Next drink"
          >
            <svg aria-hidden="true" focusable="false" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M8 4l6 6-6 6" />
            </svg>
          </button>
        )}
      </div>
    </motion.div>
  );
};
