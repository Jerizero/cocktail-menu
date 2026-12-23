"use client";

import { type ReactNode } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/hooks/useReducedMotion";

type Variant = "contained" | "wide" | "full-bleed" | "narrow";
type Padding = "compact" | "standard" | "feature";
type Entrance = "fade-up" | "fade-left" | "scale-up" | "none";

interface SectionWrapperProps {
  id: string;
  children: ReactNode;
  className?: string;
  variant?: Variant;
  padding?: Padding;
  entrance?: Entrance;
  bg?: string;
}

const VARIANT_CLASSES: Record<Variant, string> = {
  contained: "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8",
  wide: "max-w-[90rem] mx-auto px-4 sm:px-6 lg:px-8",
  "full-bleed": "w-full px-4 sm:px-8 lg:px-16",
  narrow: "max-w-4xl mx-auto px-4 sm:px-6 lg:px-8",
};

const PADDING_CLASSES: Record<Padding, string> = {
  compact: "py-section-compact",
  standard: "py-section-standard",
  feature: "py-section-feature",
};

export const SectionWrapper = ({
  id,
  children,
  className,
  variant = "contained",
  padding = "standard",
  entrance = "fade-up",
  bg,
}: SectionWrapperProps) => {
  const shouldReduceMotion = useReducedMotion();
  const noAnimate = shouldReduceMotion || entrance === "none";

  const inner = (
    <motion.section
      id={id}
      tabIndex={-1}
      initial={false}
      animate={{ opacity: 1 }}
      transition={noAnimate ? { duration: 0 } : { duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className={cn(
        "relative",
        VARIANT_CLASSES[variant],
        PADDING_CLASSES[padding],
        // Preserve fixed-header anchor offset on every wrapped section (e.g. #philosophy)
        "scroll-mt-14 lg:scroll-mt-16",
        "focus:outline-none",
        className
      )}
    >
      {children}
    </motion.section>
  );

  if (bg) {
    return (
      <div className={bg}>
        {inner}
      </div>
    );
  }

  return inner;
};
