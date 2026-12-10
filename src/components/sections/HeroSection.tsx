"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { WatercolorBlob } from "@/components/ui/WatercolorBlob";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export const HeroSection = () => {
  const shouldReduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLDivElement>(null);

  // Track scroll progress through the hero section
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });

  // Content-level collapse transforms — text and spacing compress, blobs stay put
  const contentScale = useTransform(scrollYProgress, [0, 0.8], [1, 0.82]);
  const contentY = useTransform(scrollYProgress, [0, 0.8], [0, -40]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  // Collapse vertical gaps between text elements
  const contentGap = useTransform(scrollYProgress, [0, 0.8], [32, 8]);
  // Collapse the container's bottom margin so dead space closes as content fades
  const heroMargin = useTransform(scrollYProgress, [0, 0.7], [0, -180]);

  const contentStyle = shouldReduceMotion
    ? {}
    : { scale: contentScale, y: contentY, opacity: contentOpacity, gap: contentGap };

  return (
    <motion.div
      ref={sectionRef}
      id="hero"
      style={shouldReduceMotion ? {} : { marginBottom: heroMargin }}
      className="relative min-h-[75vh] flex items-center justify-center overflow-hidden px-4"
    >
      {/* Watercolor blobs — stay fixed, content collapses independently */}
      <WatercolorBlob
        color="#A94E0F"
        className="-top-10 -left-16 sm:top-6 sm:-left-20 md:top-10 md:-left-32 w-[140px] h-[140px] sm:w-[360px] sm:h-[360px] md:w-[460px] md:h-[460px] opacity-60 sm:opacity-100"
        opacity={0.09}
      />
      <WatercolorBlob
        color="#1E5F32"
        className="-bottom-10 -right-14 sm:bottom-12 sm:-right-16 md:bottom-20 md:-right-24 w-[140px] h-[140px] sm:w-[280px] sm:h-[280px] md:w-[380px] md:h-[380px] opacity-60 sm:opacity-100"
        variant={1}
        opacity={0.09}
      />

      <motion.div
        style={contentStyle}
        className="relative z-10 text-center max-w-3xl mx-auto flex flex-col items-center"
      >
        <motion.h1
          initial={shouldReduceMotion ? {} : { opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="font-serif text-5xl sm:text-6xl md:text-7xl lg:text-8xl text-text-primary leading-tight"
        >
          <span className="text-amber">El Campo</span>
        </motion.h1>

        <motion.p
          initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.6,
            delay: 0.2,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="font-serif text-2xl sm:text-3xl text-text-secondary/80 tracking-tight"
        >
          A Dominican Cocktail Bar Concept
        </motion.p>

        <motion.p
          initial={shouldReduceMotion ? {} : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.6,
            delay: 0.4,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="text-base sm:text-lg text-text-muted max-w-xl"
        >
          15 drinks rooted in family heritage from{" "}
          <span className="text-amber font-medium">Samaná</span> &amp;{" "}
          <span className="text-warm-brown font-medium">Tenares</span>.
          <br />
          Technique-forward, story-driven.
        </motion.p>

        <motion.div
          initial={shouldReduceMotion ? {} : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="flex items-center justify-center gap-8 text-sm text-text-muted"
        >
          <span>R&amp;D Collection</span>
          <span className="w-1 h-1 rounded-full bg-text-muted" />
          <span>15 Drinks</span>
        </motion.div>
      </motion.div>
    </motion.div>
  );
};
