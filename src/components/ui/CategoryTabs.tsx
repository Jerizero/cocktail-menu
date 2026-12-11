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

export const getCategoryTabId = (category: Category) => `category-tab-${category}`;

export const CategoryTabs = ({ active, onChange }: Props) => {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex: number | null = null;

    switch (event.key) {
      case "ArrowRight":
        nextIndex = (index + 1) % TABS.length;
        break;
      case "ArrowLeft":
        nextIndex = (index - 1 + TABS.length) % TABS.length;
        break;
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = TABS.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    onChange(TABS[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  };

  return (
    <div
      role="tablist"
      aria-label="Drink categories"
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
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`relative px-4 py-2.5 text-sm font-medium rounded-md transition-colors duration-200 ${
              isActive ? "text-white" : "text-text-secondary hover:text-text-primary"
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
            <span className="relative z-10">{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};
