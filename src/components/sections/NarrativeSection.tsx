"use client";

import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { SectionWrapper } from "@/components/ui/SectionWrapper";

export const NarrativeSection = () => {
  const shouldReduceMotion = useReducedMotion();
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <SectionWrapper id="narrative" variant="narrow" padding="feature" entrance="none" className="relative">
      <motion.div
        initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.7, ease }}
        className="relative z-10 space-y-8"
      >
        {/* Pull quote */}
        <p className="font-serif text-section-title text-text-primary leading-snug tracking-tight">
          <span className="text-amber italic">El Campo</span> is Dominican
          heritage in a cold glass&mdash;tradition that keeps moving.
        </p>

        <div className="w-16 h-px bg-warm-brown/30" />

        {/* Transformation paragraph */}
        <motion.p
          initial={shouldReduceMotion ? {} : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, delay: 0.15, ease }}
          className="font-serif text-card-title md:text-subheading text-text-secondary leading-relaxed"
        >
          A caldero full of rice, left to stick and char&mdash;that concon
          gets fat-washed into scotch for a highball. Mab&iacute; bark sits in a jar
          fermenting for days, then meets rye and lime. Morir
          so&ntilde;ando&mdash;the orange-and-milk drink every Dominican kid
          grew up on&mdash;gets clarified and fortified. Every drink starts in
          the same place: something your mami made, something your
          t&iacute;a poured, something that smelled like home.
        </motion.p>

        {/* Place paragraph */}
        <motion.p
          initial={shouldReduceMotion ? {} : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, delay: 0.3, ease }}
          className="font-serif text-card-title md:text-subheading text-text-secondary leading-relaxed"
        >
          Two towns anchor the whole menu.{" "}
          <span className="text-amber font-medium">Saman&aacute;</span>&mdash;coconut
          palms, salt air, fishing boats, and a trace of African-American
          heritage from freed people who arrived in 1824.{" "}
          <span className="text-warm-brown font-medium">Tenares</span>&mdash;red
          earth, cacao, tobacco, coffee at altitude.
        </motion.p>
      </motion.div>
    </SectionWrapper>
  );
};
