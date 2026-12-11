"use client";

import { useRef, type KeyboardEvent } from "react";
import { motion } from "framer-motion";
import type { Category } from "@/data/types";
import { CATEGORY_COLORS } from "@/lib/colors";

interface Props {
  active: Category;
  onChange: (cat: Category) => void;
}

const TABS: { id: Category; label: string }[] = [
  { id: "aperitivos", label: "Aperitivos" },
  { id: "caracter", label: "Carácter" },
  { id: "fuertes", label: "Fuertes" },
  { id: "refrescantes", label: "Refrescantes" },
];

export const getCategoryTabId = (cat: Category) => `tab-${cat}`;

export const CategoryTabs = ({ active, onChange }: Props) => {
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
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
    onChange(TABS[nextIndex].id);
    buttonRefs.current[nextIndex]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Cocktail categories"
      className="flex gap-1 p-1 bg-cream-dark rounded-lg w-full md:w-fit mb-8 overflow-x-auto"
      style={{ scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
    >
      {TABS.map((tab, index) => {
        const isActive = active === tab.id;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={getCategoryTabId(tab.id)}
            aria-selected={isActive}
            aria-controls="menu-tabpanel"
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`relative shrink-0 px-4 py-2.5 text-sm rounded-md transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 ${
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
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
              />
            )}
            <span
              lang="es"
              className={`relative z-10 ${
                isActive ? "underline decoration-2 underline-offset-4" : ""
              }`}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
