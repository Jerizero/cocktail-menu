"use client";

import { useSyncExternalStore } from "react";

/**
 * SSR-safe mobile breakpoint detection using matchMedia.
 * Defaults to false (desktop) to prevent Next.js hydration mismatches.
 */
export const useIsMobile = (breakpoint = 768): boolean => {
  const query = `(max-width: ${breakpoint - 1}px)`;
  return useSyncExternalStore(
    (onStoreChange) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
};
