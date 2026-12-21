"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export const PhilosophySection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const shouldReduceMotion = useReducedMotion();

  return (
    <section
      id="philosophy"
      tabIndex={-1}
      className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-12 scroll-mt-14 lg:scroll-mt-16 focus:outline-none"
    >
      <motion.div
        ref={ref}
        initial={false}
        animate={isInView || shouldReduceMotion ? { opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="text-center"
      >
        <p className="text-text-secondary text-lg md:text-xl leading-relaxed italic">
          Dominican{" "}
          <em className="text-text-primary font-medium not-italic">
            tradition
          </em>{" "}
          distilled into liquid form.
        </p>
        <ul className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-text-muted text-sm mt-4 tracking-wider uppercase">
          <li>Technique-forward</li>
          <li aria-hidden="true" className="hidden sm:block h-3.5 w-px bg-border" />
          <li>Story-driven</li>
          <li aria-hidden="true" className="hidden sm:block h-3.5 w-px bg-border" />
          <li>Family-rooted</li>
        </ul>
      </motion.div>
    </section>
  );
};
