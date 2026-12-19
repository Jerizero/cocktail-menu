"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { AnimatePresence } from "framer-motion";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { SectionHeading } from "@/components/ui/SectionHeading";
import {
  CategoryTabs,
  type MenuFilter,
  MENU_PANEL_ID,
  getCategoryTabId,
} from "@/components/ui/CategoryTabs";
import { DrinkCard } from "@/components/ui/DrinkCard";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { drinks } from "@/data/drinks";
import type { Drink } from "@/data/types";
import { slugify } from "@/lib/utils";
import { useDrinkNavigation } from "@/hooks/useDrinkNavigation";

export const MenuSection = () => {
  const [activeCategory, setActiveCategory] = useState<MenuFilter>("all");
  const [selectedDrink, setSelectedDrink] = useState<Drink | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const isModalOpenRef = useRef(false);
  const { pendingDrinkId, clearPendingDrink } = useDrinkNavigation();

  const filtered = activeCategory === "all" ? drinks : drinks.filter((d) => d.category === activeCategory);

  const openDrink = useCallback((drink: Drink, explicitTrigger?: HTMLElement | null) => {
    if (!isModalOpenRef.current) {
      if (explicitTrigger !== undefined) {
        triggerRef.current = explicitTrigger;
      } else if (document.activeElement instanceof HTMLElement) {
        triggerRef.current = document.activeElement;
      }
    }
    isModalOpenRef.current = true;
    setSelectedDrink(drink);
    window.history.replaceState(null, "", `#drink-${drink.slug}`);
  }, []);

  const closeDrink = useCallback(() => {
    isModalOpenRef.current = false;
    setSelectedDrink(null);
    window.history.replaceState(null, "", window.location.pathname);
  }, []);

  const restoreFocus = useCallback((modalNode?: HTMLElement | null) => {
    if (isModalOpenRef.current) return;
    const trigger = triggerRef.current;
    triggerRef.current = null;
    const active = document.activeElement;
    if (active && active !== document.body && active !== document.documentElement && active.isConnected && !modalNode?.contains(active)) {
      return;
    }
    if (trigger && trigger.isConnected) {
      trigger.focus();
    }
  }, []);

  // Handle cross-section navigation: when another section requests a drink modal
  useEffect(() => {
    if (pendingDrinkId === null) return;
    const drink = drinks.find((d) => d.id === pendingDrinkId);
    if (!drink) {
      clearPendingDrink();
      return;
    }
    const crossSectionTrigger =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    let outerFrameId = 0;
    let innerFrameId = 0;
    outerFrameId = window.requestAnimationFrame(() => {
      setActiveCategory(drink.category);
      innerFrameId = window.requestAnimationFrame(() => {
        openDrink(drink, crossSectionTrigger);
        clearPendingDrink();
      });
    });

    return () => {
      window.cancelAnimationFrame(outerFrameId);
      window.cancelAnimationFrame(innerFrameId);
    };
  }, [pendingDrinkId, clearPendingDrink, openDrink]);

  // Navigate between drinks within the same category
  const currentIndex = selectedDrink ? filtered.findIndex(d => d.id === selectedDrink.id) : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < filtered.length - 1;

  const goToPrev = useCallback(() => {
    if (hasPrev) {
      const prev = filtered[currentIndex - 1];
      setSelectedDrink(prev);
      window.history.replaceState(null, "", `#drink-${prev.slug}`);
    }
  }, [filtered, currentIndex, hasPrev]);

  const goToNext = useCallback(() => {
    if (hasNext) {
      const next = filtered[currentIndex + 1];
      setSelectedDrink(next);
      window.history.replaceState(null, "", `#drink-${next.slug}`);
    }
  }, [filtered, currentIndex, hasNext]);

  // URL hash → open modal on load
  useEffect(() => {
    const syncFromHash = () => {
      const hash = window.location.hash;
      if (hash.startsWith("#drink-")) {
        const slug = hash.replace("#drink-", "");
        const drink = drinks.find((d) => d.slug === slug || slugify(d.name) === slug);
        if (drink) {
          isModalOpenRef.current = true;
          setActiveCategory(drink.category);
          setSelectedDrink(drink);
        }
      }
    };

    const rafId = requestAnimationFrame(syncFromHash);
    window.addEventListener("hashchange", syncFromHash);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("hashchange", syncFromHash);
    };
  }, []);

  return (
    <SectionWrapper id="menu" variant="wide">
      <SectionHeading
        title={`The ${drinks.length}-Drink Menu`}
        subtitle="Dominican food culture distilled into liquid form"
      />

      {/* Sticky tabs — stays below fixed header on mobile so you don't have to scroll up to switch categories */}
      <div className="sticky top-[calc(3rem+env(safe-area-inset-top))] lg:static z-20 bg-cream -mx-4 px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0 py-2 lg:py-0 mb-6 lg:mb-8">
        <CategoryTabs
          active={activeCategory}
          onChange={setActiveCategory}
          panelId={MENU_PANEL_ID}
        />
      </div>

      <div
        id={MENU_PANEL_ID}
        role="tabpanel"
        aria-labelledby={getCategoryTabId(activeCategory)}
        tabIndex={0}
        className={
          filtered.length <= 2
            ? "grid sm:grid-cols-2 gap-4"
            : filtered.length === 4
              ? "grid sm:grid-cols-2 xl:grid-cols-4 gap-4"
              : filtered.length === 5
                ? "grid sm:grid-cols-2 lg:grid-cols-3 gap-4"
                : "grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
        }
      >
        {filtered.map((drink, i) => (
          <DrinkCard
            key={drink.id}
            drink={drink}
            index={i}
            onClick={() => openDrink(drink)}
          />
        ))}
      </div>

      <AnimatePresence>
        {selectedDrink && (
          <DrinkModal
            drink={selectedDrink}
            onClose={closeDrink}
            onRestoreFocus={restoreFocus}
            onPrev={goToPrev}
            onNext={goToNext}
            hasPrev={hasPrev}
            hasNext={hasNext}
            currentIndex={currentIndex}
            totalCount={filtered.length}
          />
        )}
      </AnimatePresence>
    </SectionWrapper>
  );
};
