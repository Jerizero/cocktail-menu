"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { Eyebrow } from "@/components/ui/Eyebrow";

export const PhilosophySection = () => {
  const ref = useRef(null);
  const isInView = useInView(ref, { once: true, margin: "-100px" });
  const shouldReduceMotion = useReducedMotion();

  return (
    <SectionWrapper
      id="philosophy"
      variant="narrow"
      padding="compact"
      entrance="none"
      className="max-w-3xl"
    >
      <motion.div
        ref={ref}
        initial={shouldReduceMotion ? {} : { opacity: 0, y: 16 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="text-center"
      >
        <p className="text-text-secondary text-card-title leading-relaxed italic">
          Dominican{" "}
          <em className="text-text-primary font-medium not-italic">
            tradition
          </em>{" "}
          distilled into liquid form.
        </p>
        <Eyebrow as="p" className="mt-4">
          Technique-forward &middot; Story-driven &middot; Family-rooted
        </Eyebrow>
      </motion.div>
    </SectionWrapper>
  );
};
