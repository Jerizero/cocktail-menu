"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { SectionWrapper } from "@/components/ui/SectionWrapper";

export const PhilosophySection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const shouldReduceMotion = useReducedMotion();

  return (
    <SectionWrapper id="philosophy" variant="narrow" padding="compact" entrance="none">
      <motion.div
        ref={ref}
        initial={false}
        animate={isInView || shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-3xl mx-auto text-center"
      >
        <p className="text-text-secondary text-card-title leading-relaxed italic">
          Dominican{" "}
          <em className="text-text-primary font-medium not-italic">
            tradition
          </em>{" "}
          distilled into liquid form.
        </p>
        <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-text-muted text-eyebrow font-semibold mt-4 tracking-wider uppercase">
          <li>Technique-forward</li>
          <li aria-hidden="true" className="hidden sm:block h-3.5 w-px bg-border" />
          <li>Story-driven</li>
          <li aria-hidden="true" className="hidden sm:block h-3.5 w-px bg-border" />
          <li>Family-rooted</li>
        </ul>
      </motion.div>
    </SectionWrapper>
  );
};
