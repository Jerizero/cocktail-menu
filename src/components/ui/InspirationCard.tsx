"use client";

import { motion } from "framer-motion";
import type { Inspiration } from "@/data/types";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { surfaceCardClasses } from "./SurfaceCard";

interface Props {
  inspiration: Inspiration;
  index: number;
}

export const InspirationCard = ({ inspiration, index }: Props) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.article
      initial={shouldReduceMotion ? {} : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{
        duration: 0.4,
        delay: index * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={surfaceCardClasses({
        tone: "default",
        padding: "default",
        className:
          "flex flex-col justify-between flex-shrink-0 w-72 max-w-[calc(100vw-2rem)] sm:max-w-none snap-start hover:border-amber/30 transition-colors duration-200 break-words",
      })}
    >
      <div>
        <h3 className="font-serif text-lg text-text-primary mb-1">
          {inspiration.name}
        </h3>
        {inspiration.handle && (
          <p className="text-sm text-amber mb-3">{inspiration.handle}</p>
        )}
        <p className="text-sm text-text-secondary leading-relaxed">
          {inspiration.description}
        </p>
      </div>
      {(inspiration.highlight || inspiration.keyInsight) && (
        <div className="mt-4 pt-3 border-t border-border/40 space-y-2.5">
          {inspiration.highlight && (
            <p className="text-xs text-text-muted italic leading-relaxed">
              {inspiration.highlight}
            </p>
          )}
          {inspiration.keyInsight && (
            <p className="text-xs text-amber/80 leading-relaxed">
              {inspiration.keyInsight}
            </p>
          )}
        </div>
      )}
    </motion.article>
  );
};
