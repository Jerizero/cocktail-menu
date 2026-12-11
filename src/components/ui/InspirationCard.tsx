"use client";

import { useId, useState } from "react";
import { motion } from "framer-motion";
import type { Inspiration, InspirationBrandMark } from "@/data/types";
import { useReducedMotion } from "@/hooks/useReducedMotion";

interface Props {
  inspiration: Inspiration;
  index: number;
}

const renderBrandMark = (
  brandMark: InspirationBrandMark | undefined,
  name: string
) => {
  switch (brandMark) {
    case "botanical-crest":
      return (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 22v-9" />
          <path d="M12 13C12 8 7 5 4 5c0 4 3 8 8 8Z" />
          <path d="M12 13c0-5 5-8 8-8 0 4-3 8-8 8Z" />
        </svg>
      );
    case "pearl":
      return (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="5" />
          <circle cx="12" cy="12" r="9" strokeDasharray="2 3" />
        </svg>
      );
    case "monogram-a":
      return <span className="font-serif text-xs font-semibold">A</span>;
    case "compass":
      return (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
      );
    case "coupe":
      return (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 6h14c0 4.5-3.1 7-7 7s-7-2.5-7-7Z" />
          <path d="M12 13v7" />
          <path d="M8 20h8" />
        </svg>
      );
    case "flask":
      return (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 3h6" />
          <path d="M10 3v5.5L5.2 17.6A2 2 0 0 0 7 20.5h10a2 2 0 0 0 1.8-2.9L14 8.5V3" />
          <path d="M7.5 15h9" />
        </svg>
      );
    case "ferment":
      return (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8 4h8" />
          <rect x="6" y="7" width="12" height="13" rx="3" />
          <circle cx="10" cy="13" r="1" fill="currentColor" stroke="none" />
          <circle cx="14" cy="15.5" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="12" cy="10.5" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      );
    case "steaming-cup":
      return (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 10h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5v-5Z" />
          <path d="M16 11h2a2 2 0 0 1 0 4h-2" />
          <path d="M8.5 6.5c0-1 .8-1.5.8-2.5" />
          <path d="M12.5 6.5c0-1 .8-1.5.8-2.5" />
        </svg>
      );
    case "brine-drop":
      return (
        <svg
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 3.5c3.5 4.8 6 8.2 6 11.2a6 6 0 1 1-12 0c0-3 2.5-6.4 6-11.2Z" />
          <path d="M9.5 15.5a2.5 2.5 0 0 0 2.5 2.5" />
        </svg>
      );
    default:
      return (
        <span className="font-serif text-xs font-semibold">
          {name.charAt(0).toUpperCase()}
        </span>
      );
  }
};

export const InspirationCard = ({ inspiration, index }: Props) => {
  const shouldReduceMotion = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const detailsId = useId();

  const linkLabel = inspiration.handle ?? inspiration.name;

  return (
    <motion.article
      initial={shouldReduceMotion ? {} : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={
        shouldReduceMotion
          ? { duration: 0 }
          : {
              duration: 0.4,
              delay: index * 0.06,
              ease: [0.22, 1, 0.36, 1],
            }
      }
      className="bg-white/75 border border-border/70 rounded-xl p-6 flex flex-col justify-between shadow-[0_2px_10px_rgba(28,25,23,0.025)] hover:border-amber/30 hover:shadow-[0_6px_20px_rgba(28,25,23,0.05)] transition-all duration-200"
    >
      <div>
        <div className="flex items-center gap-3 mb-2">
          <span
            aria-hidden="true"
            data-brand-mark={inspiration.brandMark ?? "monogram"}
            className="w-8 h-8 rounded-full bg-cream-dark/80 border border-border flex items-center justify-center text-amber shrink-0"
          >
            {renderBrandMark(inspiration.brandMark, inspiration.name)}
          </span>
          <h3 className="font-serif text-xl text-text-primary leading-snug">
            {inspiration.name}
          </h3>
        </div>

        <div className="mb-3.5 pl-11">
          {inspiration.url ? (
            <a
              href={inspiration.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 py-0.5 text-sm text-amber underline decoration-amber/60 underline-offset-2 hover:text-warm-brown transition-colors rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber"
            >
              <span>{linkLabel}</span>
              <span aria-hidden="true" className="text-xs leading-none">
                ↗
              </span>
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : inspiration.category === "philosophy" ? (
            <span className="text-xs font-medium text-text-secondary tracking-wide uppercase">
              Menu Philosophy
            </span>
          ) : null}
        </div>

        <p
          className={`text-sm text-text-secondary leading-relaxed mb-3.5 ${
            expanded ? "" : "line-clamp-4"
          }`}
        >
          {inspiration.description}
        </p>

        {inspiration.highlight && (
          <p
            className={`text-xs text-text-secondary/90 italic mb-3 ${
              expanded ? "" : "line-clamp-2"
            }`}
          >
            {inspiration.highlight}
          </p>
        )}

        {inspiration.keyInsight && expanded && (
          <div
            id={detailsId}
            className="text-sm leading-relaxed text-warm-brown border-t border-border/60 pt-3 mt-1"
          >
            {inspiration.keyInsight}
          </div>
        )}
      </div>

      <div className="mt-4 pt-1">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls={inspiration.keyInsight ? detailsId : undefined}
          className="inline-flex items-center py-1.5 px-1 -mx-1 text-xs font-medium text-text-secondary hover:text-amber transition-colors rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber"
        >
          {expanded ? "Show less" : "Read more"}
        </button>
      </div>
    </motion.article>
  );
};
