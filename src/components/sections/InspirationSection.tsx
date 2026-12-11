"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { InspirationCard } from "@/components/ui/InspirationCard";
import { inspirations } from "@/data/inspirations";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const FALLBACK_CARD_STEP = 304;
const SCROLL_EPSILON = 1;

export const InspirationSection = () => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(true);

  const updateScrollButtons = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setCanScrollPrev(el.scrollLeft > SCROLL_EPSILON);
    setCanScrollNext(
      el.scrollLeft + el.clientWidth < el.scrollWidth - SCROLL_EPSILON
    );
  }, []);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const frameId = requestAnimationFrame(updateScrollButtons);
    el.addEventListener("scroll", updateScrollButtons, { passive: true });
    window.addEventListener("resize", updateScrollButtons);

    return () => {
      cancelAnimationFrame(frameId);
      el.removeEventListener("scroll", updateScrollButtons);
      window.removeEventListener("resize", updateScrollButtons);
    };
  }, [updateScrollButtons]);

  const scrollByCard = useCallback(
    (direction: -1 | 1) => {
      const el = scrollContainerRef.current;
      if (!el) return;

      const firstCard = el.firstElementChild as HTMLElement | null;
      const computedGap = Number.parseFloat(
        window.getComputedStyle(el).columnGap ||
          window.getComputedStyle(el).gap ||
          "16"
      );
      const gap = Number.isNaN(computedGap) ? 16 : computedGap;
      const step =
        firstCard && firstCard.offsetWidth > 0
          ? firstCard.offsetWidth + gap
          : FALLBACK_CARD_STEP;

      el.scrollBy({
        left: direction * step,
        behavior: shouldReduceMotion ? "instant" : "smooth",
      });
    },
    [shouldReduceMotion]
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollByCard(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollByCard(-1);
    }
  };

  return (
    <SectionWrapper id="inspiration" padding="md">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8 [&>div]:mb-0">
        <SectionHeading
          title="The Influences"
          subtitle="Bars, creators, and philosophies that shaped this menu"
        />

        <div
          role="group"
          aria-label="Carousel controls"
          className="flex items-center gap-2.5 shrink-0"
        >
          <button
            type="button"
            aria-label="Previous influence"
            disabled={!canScrollPrev}
            onClick={() => scrollByCard(-1)}
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-lg flex items-center justify-center bg-white text-text-primary border border-border shadow-sm hover:bg-cream-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:bg-cream-dark/80 disabled:text-text-muted/60 disabled:border-border/60 disabled:shadow-none disabled:cursor-not-allowed"
          >
            <svg
              aria-hidden="true"
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 20 20"
            >
              <path
                d="M12.5 15l-5-5 5-5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            aria-label="Next influence"
            disabled={!canScrollNext}
            onClick={() => scrollByCard(1)}
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-lg flex items-center justify-center bg-white text-text-primary border border-border shadow-sm hover:bg-cream-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:bg-cream-dark/80 disabled:text-text-muted/60 disabled:border-border/60 disabled:shadow-none disabled:cursor-not-allowed"
          >
            <svg
              aria-hidden="true"
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              viewBox="0 0 20 20"
            >
              <path
                d="M7.5 5l5 5-5 5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <div className="relative -mx-4 sm:-mx-6 lg:-mx-8">
        <div
          ref={scrollContainerRef}
          tabIndex={0}
          role="region"
          aria-label="Influences carousel"
          onKeyDown={handleKeyDown}
          onScroll={updateScrollButtons}
          className="flex items-stretch gap-4 overflow-x-auto px-4 sm:px-6 lg:px-8 scroll-px-4 sm:scroll-px-6 lg:scroll-px-8 pt-1 pb-4 snap-x snap-mandatory scrollbar-hide rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          {inspirations.map((inspiration, i) => (
            <InspirationCard
              key={inspiration.name}
              inspiration={inspiration}
              index={i}
            />
          ))}
        </div>
      </div>
    </SectionWrapper>
  );
};
