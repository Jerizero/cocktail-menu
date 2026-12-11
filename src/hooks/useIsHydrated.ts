"use client";

import { useSyncExternalStore } from "react";

const emptySubscribe = () => () => {};

/**
 * Returns false during SSR and initial hydration, then true on the client.
 * Safe for gating client-only portals without hydration mismatches.
 */
export const useIsHydrated = (): boolean =>
  useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
