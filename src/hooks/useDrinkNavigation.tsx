"use client";

import { createContext, useContext, useState, useCallback, useRef, type ReactNode } from "react";
import { drinks } from "@/data/drinks";

interface DrinkNavigationContextValue {
  /** The drink currently requested to be opened from outside MenuSection */
  pendingDrinkId: number | null;
  /** Call from any section to scroll to menu and open a drink modal */
  openDrinkModal: (drinkId: number) => void;
  /** Called by MenuSection after consuming the pending drink */
  clearPendingDrink: () => void;
  /** Returns and clears the element that triggered cross-section navigation */
  consumeTriggerElement: () => HTMLElement | null;
}

const DrinkNavigationContext = createContext<DrinkNavigationContextValue | null>(null);

export const DrinkNavigationProvider = ({ children }: { children: ReactNode }) => {
  const [pendingDrinkId, setPendingDrinkId] = useState<number | null>(null);
  const triggerElementRef = useRef<HTMLElement | null>(null);

  const openDrinkModal = useCallback((drinkId: number) => {
    const drink = drinks.find((d) => d.id === drinkId);
    if (!drink) return;

    triggerElementRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    setPendingDrinkId(drinkId);

    // Scroll to menu section
    const menuEl = document.getElementById("menu");
    if (menuEl) {
      menuEl.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const clearPendingDrink = useCallback(() => {
    setPendingDrinkId(null);
  }, []);

  const consumeTriggerElement = useCallback(() => {
    const el = triggerElementRef.current;
    triggerElementRef.current = null;
    return el;
  }, []);

  return (
    <DrinkNavigationContext.Provider
      value={{ pendingDrinkId, openDrinkModal, clearPendingDrink, consumeTriggerElement }}
    >
      {children}
    </DrinkNavigationContext.Provider>
  );
};

export const useDrinkNavigation = (): DrinkNavigationContextValue => {
  const ctx = useContext(DrinkNavigationContext);
  if (!ctx) {
    throw new Error("useDrinkNavigation must be used within DrinkNavigationProvider");
  }
  return ctx;
};
