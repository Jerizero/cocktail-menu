"use client";

import { useState, useEffect, useCallback, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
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
import { DrinkNotFoundToast } from "@/components/ui/DrinkNotFoundToast";
import { drinks } from "@/data/drinks";
import type { Drink } from "@/data/types";
import {
  DRINK_HASH_PREFIX,
  parseDrinkHash,
  clearDrinkHash,
} from "@/lib/drinkHash";
import { useDrinkNavigation } from "@/hooks/useDrinkNavigation";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const emptySubscribe = () => () => {};
const getClientHydrated = () => true;
const getServerHydrated = () => false;

export const MenuSection = () => {
  const [activeCategory, setActiveCategory] = useState<MenuFilter>("all");
  const [selectedDrink, setSelectedDrink] = useState<Drink | null>(null);
  const triggerRef = useRef<HTMLElement | null>(null);
  const isModalOpenRef = useRef(false);
  const [notFoundSlug, setNotFoundSlug] = useState<string | null>(null);
  const pushedHistoryEntryRef = useRef(false);
  const { pendingDrinkId, clearPendingDrink } = useDrinkNavigation();
  const isHydrated = useSyncExternalStore(
    emptySubscribe,
    getClientHydrated,
    getServerHydrated
  );
  const shouldReduceMotion = useReducedMotion();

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
    setNotFoundSlug(null);
    const targetHash = `${DRINK_HASH_PREFIX}${drink.slug}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState(null, "", targetHash);
      pushedHistoryEntryRef.current = true;
    }
  }, []);

  const closeDrink = useCallback(() => {
    isModalOpenRef.current = false;
    if (pushedHistoryEntryRef.current) {
      pushedHistoryEntryRef.current = false;
      window.history.back();
      return;
    }
    setSelectedDrink(null);
    clearDrinkHash();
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

  const handleBrowseMenu = useCallback(() => {
    setNotFoundSlug(null);
    const menuEl = document.getElementById("menu");
    if (menuEl) {
      menuEl.scrollIntoView({ behavior: shouldReduceMotion ? "auto" : "smooth" });
    }
  }, [shouldReduceMotion]);

  // Handle cross-section navigation: when another section requests a drink modal
  useEffect(() => {
    if (pendingDrinkId === null) return;
    const drink = drinks.find((d) => d.id === pendingDrinkId);
    if (!drink) {
      const id = window.setTimeout(() => clearPendingDrink(), 0);
      return () => window.clearTimeout(id);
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
  const currentIndex = selectedDrink
    ? filtered.findIndex((d) => d.id === selectedDrink.id)
    : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < filtered.length - 1;

  const goToPrev = useCallback(() => {
    if (hasPrev) {
      const prev = filtered[currentIndex - 1];
      setSelectedDrink(prev);
      window.history.replaceState(
        window.history.state,
        "",
        `${DRINK_HASH_PREFIX}${prev.slug}`
      );
    }
  }, [filtered, currentIndex, hasPrev]);

  const goToNext = useCallback(() => {
    if (hasNext) {
      const next = filtered[currentIndex + 1];
      setSelectedDrink(next);
      window.history.replaceState(
        window.history.state,
        "",
        `${DRINK_HASH_PREFIX}${next.slug}`
      );
    }
  }, [filtered, currentIndex, hasNext]);

  // Sync URL hash on initial mount, hashchange, and browser back/forward (popstate)
  useEffect(() => {
    let cancelled = false;
    let preserveToastOnBack = false;

    const initialMatch = parseDrinkHash(window.location.hash);
    if (initialMatch.status === "found") {
      const existingState =
        window.history.state && typeof window.history.state === "object"
          ? window.history.state
          : {};
      window.history.replaceState(
        { ...existingState, drinkLanding: true },
        ""
      );
    }

    const syncFromHash = (match = parseDrinkHash(window.location.hash)) => {
      if (cancelled) return;

      if (match.status === "found") {
        if (preserveToastOnBack) {
          pushedHistoryEntryRef.current = false;
          isModalOpenRef.current = false;
          setSelectedDrink(null);
          clearDrinkHash();
          return;
        }
        isModalOpenRef.current = true;
        setActiveCategory(match.drink.category);
        setSelectedDrink(match.drink);
        setNotFoundSlug(null);
      } else if (match.status === "not-found") {
        isModalOpenRef.current = false;
        setSelectedDrink(null);
        if (pushedHistoryEntryRef.current) {
          pushedHistoryEntryRef.current = false;
          preserveToastOnBack = true;
          window.history.back();
        } else {
          clearDrinkHash();
        }
        setNotFoundSlug(match.slug || "unknown");
      } else {
        isModalOpenRef.current = false;
        setSelectedDrink(null);
        if (!preserveToastOnBack) {
          setNotFoundSlug(null);
        }
      }
    };

    const handlePopState = () => {
      pushedHistoryEntryRef.current = false;
      const match = parseDrinkHash(window.location.hash);
      // Defer invalid #drink- handling to the accompanying hashchange event
      // so replaceState does not clear the hash before hashchange can pop it.
      if (match.status === "not-found") return;
      syncFromHash(match);
    };

    const handleHashChange = () => {
      const match = parseDrinkHash(window.location.hash);
      const isDrinkLanding = Boolean(
        window.history.state &&
          typeof window.history.state === "object" &&
          (window.history.state as { drinkLanding?: unknown }).drinkLanding
      );
      pushedHistoryEntryRef.current =
        !isDrinkLanding &&
        (match.status === "found" || match.status === "not-found");
      syncFromHash(match);
      if (preserveToastOnBack && match.status !== "not-found") {
        preserveToastOnBack = false;
      }
    };

    queueMicrotask(() => syncFromHash());
    window.addEventListener("hashchange", handleHashChange);
    window.addEventListener("popstate", handlePopState);

    return () => {
      cancelled = true;
      window.removeEventListener("hashchange", handleHashChange);
      window.removeEventListener("popstate", handlePopState);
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

      {isHydrated &&
        createPortal(
          <>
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

            <div
              aria-live="polite"
              aria-atomic="true"
              className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
            >
              <AnimatePresence>
                {notFoundSlug !== null && (
                  <DrinkNotFoundToast
                    key={notFoundSlug}
                    onDismiss={() => setNotFoundSlug(null)}
                    onBrowseMenu={handleBrowseMenu}
                  />
                )}
              </AnimatePresence>
            </div>
          </>,
          document.body
        )}
    </SectionWrapper>
  );
};
