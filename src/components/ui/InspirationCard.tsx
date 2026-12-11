"use client";

import { motion } from "framer-motion";
import type { Inspiration } from "@/data/types";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { SurfaceCard } from "./SurfaceCard";

interface Props {
  inspiration: Inspiration;
  index: number;
}

export const InspirationCard = ({ inspiration, index }: Props) => {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduceMotion ? {} : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{
        duration: 0.4,
        delay: index * 0.08,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="flex-shrink-0 w-72 snap-start"
    >
      <SurfaceCard
        tone="default"
        padding="default"
        className="h-full hover:border-amber/30 transition-colors duration-200"
      >
        <p className="font-serif text-card-title text-text-primary mb-1">
          {inspiration.name}
        </p>
        {inspiration.handle && (
          <p className="text-body-sm text-amber mb-3">{inspiration.handle}</p>
        )}
        <p className="text-body-sm text-text-secondary leading-relaxed line-clamp-4">
          {inspiration.description}
        </p>
        {inspiration.highlight && (
          <p className="text-caption text-text-muted mt-3 italic line-clamp-2">
            {inspiration.highlight}
          </p>
        )}
        {inspiration.keyInsight && (
          <p className="text-caption text-amber/80 mt-3 leading-relaxed line-clamp-3">
            {inspiration.keyInsight}
          </p>
        )}
      </SurfaceCard>
    </motion.div>
  );
};
