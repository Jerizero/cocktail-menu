"use client";

import { forwardRef, useCallback, type ReactNode } from "react";
import { AnimatePresence, motion, useIsPresent, type HTMLMotionProps, type Variants } from "framer-motion";

export const POP_ENTER_EASE_OUT = { duration: 0.14, ease: [0, 0, 0.2, 1] as const };
export const POP_ENTER_EASE_SMOOTH = { duration: 0.14, ease: [0.22, 1, 0.36, 1] as const };
export const POP_EXIT = { duration: 0.08, ease: [0.4, 0, 1, 1] as const };
export const POP_REDUCED = { duration: 0 };

export const PopLayoutPresence = ({
  children,
  className,
  custom,
}: {
  children: ReactNode;
  className?: string;
  custom?: unknown;
}) => (
  <div className={className ? `relative ${className}` : "relative"}>
    <AnimatePresence mode="popLayout" initial={false} custom={custom}>
      {children}
    </AnimatePresence>
  </div>
);

interface PopLayoutPanelProps extends Omit<HTMLMotionProps<"div">, "variants" | "initial" | "animate" | "exit"> {
  variants: Variants;
  shouldReduceMotion: boolean;
  initial?: string;
  animate?: string;
  exit?: string;
  dialogLabel?: string;
  onNode?: (node: HTMLDivElement | null) => void;
}

export const PopLayoutPanel = forwardRef<HTMLDivElement, PopLayoutPanelProps>(function PopLayoutPanel(
  {
    variants,
    shouldReduceMotion,
    initial = "initial",
    animate = "animate",
    exit = "exit",
    className = "",
    dialogLabel,
    onNode,
    children,
    ...rest
  },
  forwardedRef
) {
  const isPresent = useIsPresent();
  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
      onNode?.(node);
    },
    [forwardedRef, onNode]
  );

  const presenceClass = isPresent ? "relative z-10" : "z-0 pointer-events-none";
  return (
    <motion.div
      {...rest}
      ref={setRefs}
      role={dialogLabel && isPresent ? "dialog" : undefined}
      aria-modal={dialogLabel && isPresent ? "true" : undefined}
      aria-label={dialogLabel && isPresent ? dialogLabel : undefined}
      aria-hidden={!isPresent || undefined}
      inert={!isPresent}
      variants={shouldReduceMotion ? undefined : variants}
      initial={shouldReduceMotion ? { opacity: 1, x: 0, y: 0 } : initial}
      animate={shouldReduceMotion ? { opacity: 1, x: 0, y: 0 } : animate}
      exit={shouldReduceMotion ? { opacity: 0, x: 0, y: 0 } : exit}
      transition={shouldReduceMotion ? POP_REDUCED : undefined}
      className={className ? `${className} ${presenceClass}` : presenceClass}
    >
      {children}
    </motion.div>
  );
});
