"use client";

import { useRef, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import type { Category } from "@/data/types";
import { CATEGORY_COLORS } from "@/lib/colors";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export const MENU_PANEL_ID = "menu-category-panel";

export const getCategoryTabId = (category: Category): string =>
  `category-tab-${category}`;

interface Props {
  active: Category;
  onChange: (cat: Category) => void;
  panelId?: string;
  ariaLabel?: string;
}

const TABS: { id: Category; label: string }[] = [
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
      className="flex gap-1 p-1 bg-cream-dark rounded-lg w-full md:w-fit overflow-x-auto"
      style={{ scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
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
            className={`relative shrink-0 px-4 py-2.5 text-sm rounded-md cursor-pointer interactive-focus interactive-press ${
              isActive
                ? "text-white font-semibold"
                : "text-text-secondary font-medium hover:text-text-primary"
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="categoryTab"
                className="absolute inset-0 rounded-md"
                style={{ backgroundColor: CATEGORY_COLORS[tab.id] }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 400, damping: 30 }
                }
              />
            )}
            <span
              lang="es"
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
