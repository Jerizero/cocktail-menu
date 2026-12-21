"use client";

import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface DrinkNotFoundToastProps {
  onDismiss: () => void;
  onBrowseMenu: () => void;
}

export const DrinkNotFoundToast = ({
  onDismiss,
  onBrowseMenu,
}: DrinkNotFoundToastProps) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      role="status"
      initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 12 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-auto w-full max-w-md rounded-2xl border border-border bg-cream/95 backdrop-blur-md shadow-2xl p-4 sm:p-5 text-text-primary"
    >
      <div className="flex items-start gap-3.5">
        <div
          aria-hidden="true"
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber/10 text-amber"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5" />
            <circle cx="12" cy="16.5" r="0.75" fill="currentColor" stroke="none" />
          </svg>
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-serif text-base font-medium text-text-primary leading-snug">
            Cocktail not found
          </p>
          <p className="mt-1 text-sm text-text-secondary leading-relaxed">
            That link doesn&apos;t match a cocktail on the current menu.
          </p>

          <div className="mt-3 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onBrowseMenu}
              className="inline-flex items-center justify-center rounded-full bg-amber px-4 py-1.5 text-xs font-medium tracking-wide text-cream transition-colors duration-200 hover:bg-warm-brown focus:outline-none focus:ring-2 focus:ring-amber/40 focus:ring-offset-2 focus:ring-offset-cream"
            >
              Browse the Menu
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="inline-flex items-center justify-center rounded-full px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors duration-200 hover:bg-cream-dark hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-amber/40"
            >
              Dismiss
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="shrink-0 rounded-full p-1.5 text-text-muted transition-colors duration-200 hover:bg-cream-dark hover:text-text-primary focus:outline-none focus:ring-2 focus:ring-amber/40"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M5 5l10 10M5 15L15 5" />
          </svg>
        </button>
      </div>
    </motion.div>
  );
};
