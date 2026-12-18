"use client";

import { useRef, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import type { Category } from "@/data/types";
import { CATEGORY_COLORS } from "@/lib/colors";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export const MENU_PANEL_ID = "menu-category-panel";

/** "all" shows every drink; the menu opens on it so all 15 are visible. */
export type MenuFilter = Category | "all";

export const getCategoryTabId = (category: MenuFilter): string =>
  `category-tab-${category}`;

interface Props {
  active: MenuFilter;
  onChange: (cat: MenuFilter) => void;
  panelId?: string;
  ariaLabel?: string;
}

const TABS: { id: MenuFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "aperitivos", label: "Aperitivos" },
  { id: "caracter", label: "Carácter" },
  { id: "fuertes", label: "Fuertes" },
  { id: "refrescantes", label: "Refrescantes" },
];

export const CategoryTabs = ({
  active,
  onChange,
  panelId = MENU_PANEL_ID,
  ariaLabel = "Drink categories",
}: Props) => {
  const shouldReduceMotion = useReducedMotion();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (
    e: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    let nextIndex: number | null = null;

    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % TABS.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = TABS.length - 1;
    }

    if (nextIndex === null) return;

    e.preventDefault();
    const nextTab = TABS[nextIndex];
    onChange(nextTab.id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="grid grid-cols-2 gap-1 p-1 bg-cream-dark rounded-lg w-full md:flex md:w-fit"
    >
      {TABS.map((tab, index) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[index] = el;
            }}
            id={getCategoryTabId(tab.id)}
            type="button"
            role="tab"
            aria-selected={isActive}
            aria-controls={panelId}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`${tab.id === "all" ? "col-span-2 md:col-span-1 " : ""}relative md:shrink-0 min-h-[44px] flex items-center justify-center px-4 py-2.5 text-sm rounded-md cursor-pointer interactive-focus interactive-press ${
              isActive
                ? "text-white font-semibold"
                : "text-text-secondary font-medium hover:text-text-primary"
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="categoryTab"
                className="absolute inset-0 rounded-md"
                style={{ backgroundColor: tab.id === "all" ? "var(--text-primary)" : CATEGORY_COLORS[tab.id] }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 400, damping: 30 }
                }
              />
            )}
            <span
              lang={tab.id === "all" ? undefined : "es"}
              className={`relative z-10 ${isActive ? "underline decoration-2 underline-offset-4" : ""}`}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
