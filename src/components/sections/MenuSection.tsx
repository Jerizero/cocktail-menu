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
  const { pendingDrinkId, clearPendingDrink } = useDrinkNavigation();
  const triggerElementRef = useRef<HTMLElement | null>(null);
  const selectedDrinkRef = useRef<Drink | null>(null);

  useEffect(() => {
    selectedDrinkRef.current = selectedDrink;
  }, [selectedDrink]);

  const filtered = activeCategory === "all" ? drinks : drinks.filter((d) => d.category === activeCategory);

  const openDrink = useCallback((drink: Drink, triggerEl?: HTMLElement | null) => {
    if (triggerEl !== undefined) {
      triggerElementRef.current = triggerEl;
    } else {
      const active = document.activeElement;
      triggerElementRef.current =
        active instanceof HTMLElement && active !== document.body ? active : null;
    }
    selectedDrinkRef.current = drink;
    setSelectedDrink(drink);
    window.history.replaceState(null, "", `#drink-${drink.slug}`);
  }, []);

  const restoreFocus = useCallback((closedDrinkId: number | null) => {
    const trigger = triggerElementRef.current;
    triggerElementRef.current = null;

    if (trigger && trigger.isConnected && trigger !== document.body) {
      trigger.focus({ preventScroll: true });
      return;
    }

    if (closedDrinkId !== null) {
      const card = document.querySelector<HTMLElement>(
        `#menu [data-drink-id="${closedDrinkId}"]`
      );
      if (card) {
        card.focus({ preventScroll: true });
        return;
      }
    }

    const heading = document.querySelector<HTMLElement>("#menu h2");
    if (heading) {
      if (!heading.hasAttribute("tabindex")) {
        heading.setAttribute("tabindex", "-1");
      }
      heading.focus({ preventScroll: true });
    }
  }, []);

  const closeDrink = useCallback(() => {
    if (selectedDrinkRef.current === null) return;
    const closedId = selectedDrinkRef.current.id;
    selectedDrinkRef.current = null;
    setSelectedDrink(null);
    window.history.replaceState(null, "", window.location.pathname);
    restoreFocus(closedId);
  }, [restoreFocus]);

  // Handle cross-section navigation: when another section requests a drink modal
  useEffect(() => {
    if (pendingDrinkId === null) return;
    const drink = drinks.find((d) => d.id === pendingDrinkId);
    if (!drink) {
      clearPendingDrink();
      return;
    }
    const active = document.activeElement;
    const trigger =
      active instanceof HTMLElement && active !== document.body ? active : null;
    let outerFrameId = 0;
    let innerFrameId = 0;
    outerFrameId = window.requestAnimationFrame(() => {
      setActiveCategory(drink.category);
      innerFrameId = window.requestAnimationFrame(() => {
        openDrink(drink, trigger);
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
    if (selectedDrinkRef.current === null) return;
    if (hasPrev) {
      const prev = filtered[currentIndex - 1];
      selectedDrinkRef.current = prev;
      setSelectedDrink(prev);
      window.history.replaceState(null, "", `#drink-${prev.slug}`);
    }
  }, [filtered, currentIndex, hasPrev]);

  const goToNext = useCallback(() => {
    if (selectedDrinkRef.current === null) return;
    if (hasNext) {
      const next = filtered[currentIndex + 1];
      selectedDrinkRef.current = next;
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
          selectedDrinkRef.current = drink;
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
            onClick={(e) => openDrink(drink, e.currentTarget)}
          />
        ))}
      </div>

      <AnimatePresence>
        {selectedDrink && (
          <DrinkModal
            drink={selectedDrink}
            onClose={closeDrink}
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
