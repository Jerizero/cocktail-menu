"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { motion, useMotionValue, useScroll, useTransform } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useIsMobile } from "@/hooks/useIsMobile";

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export const HeroSection = () => {
  const shouldReduceMotion = useReducedMotion();
  const isMobile = useIsMobile();
  const sectionRef = useRef<HTMLDivElement>(null);
  const metricsRef = useRef({ start: 0, height: 0 });

  // Track scroll progress through the hero section via window scrollY to avoid
  // Framer Motion's dev warning when the root scrolling element (`html`) is static
  const { scrollY } = useScroll();
  const scrollYProgress = useMotionValue(0);

  // Content-level collapse transforms — text and spacing compress, blobs stay put
  const contentScale = useTransform(scrollYProgress, [0, 0.8], [1, 0.82]);
  const contentY = useTransform(scrollYProgress, [0, 0.8], [0, -40]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0]);
  // Collapse vertical gaps between text elements
  const contentGap = useTransform(scrollYProgress, [0, 0.8], [32, 8]);
  // Collapse the container's bottom margin so dead space closes as content fades
  const heroMargin = useTransform(scrollYProgress, [0, 0.7], [0, -180]);

  useIsomorphicLayoutEffect(() => {
    const updateProgress = (y: number) => {
      const { start, height } = metricsRef.current;
      const progress =
        height > 0 ? Math.min(1, Math.max(0, (y - start) / height)) : 0;
      scrollYProgress.set(progress);
    };

    const measureAndUpdate = () => {
      const el = sectionRef.current;
      if (!el) return;
      const height = el.offsetHeight;
      let start = 0;
      let node: HTMLElement | null = el;
      while (node) {
        start += node.offsetTop;
        node = node.offsetParent as HTMLElement | null;
      }
      metricsRef.current = { start, height };
      updateProgress(window.scrollY);
    };

    measureAndUpdate();

    const unsubscribeScroll = scrollY.on("change", updateProgress);
    window.addEventListener("resize", measureAndUpdate);

    let resizeObserver: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined" && sectionRef.current) {
      resizeObserver = new ResizeObserver(measureAndUpdate);
      resizeObserver.observe(sectionRef.current);
    }

    return () => {
      unsubscribeScroll();
      window.removeEventListener("resize", measureAndUpdate);
      resizeObserver?.disconnect();
    };
  }, [scrollY, scrollYProgress]);

  const contentStyle = shouldReduceMotion
    ? {}
    : { scale: contentScale, y: contentY, opacity: contentOpacity, gap: contentGap };

  return (
    <motion.div
      ref={sectionRef}
      id="hero"
      tabIndex={-1}
      style={shouldReduceMotion ? {} : { marginBottom: heroMargin }}
      className="relative min-h-[75vh] flex items-center justify-center overflow-hidden px-4 focus:outline-none"
    >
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
