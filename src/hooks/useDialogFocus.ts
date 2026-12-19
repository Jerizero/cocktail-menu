"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "a[href]",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

export function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if (el.hasAttribute("hidden") || el.closest("[hidden], [inert]")) {
    return false;
  }
  if (el.getAttribute("aria-hidden") === "true") {
    return false;
  }

  if (typeof el.checkVisibility === "function") {
    return el.checkVisibility({ checkOpacity: false, checkVisibilityCSS: true });
  }

  const hasStylesheets = document.styleSheets.length > 0;
  let current: HTMLElement | null = el;
  while (current) {
    if (current.style.display === "none" || current.style.visibility === "hidden") {
      return false;
    }
    if (hasStylesheets) {
      const style = window.getComputedStyle(current);
      if (style.display === "none" || style.visibility === "hidden") {
        return false;
      }
    }
    current = current.parentElement;
  }

  return true;
}

export function getVisibleFocusables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    isElementVisible
  );
}

interface UseDialogFocusOptions {
  containerRef: RefObject<HTMLElement | null>;
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Changes whenever the dialog's active content/controls change (e.g. drink switch). */
  activeKey?: string | number;
  /** Whether to restore focus to the previously focused element on unmount (default: true). */
  restoreFocusOnUnmount?: boolean;
}

export function useDialogFocus({
  containerRef,
  initialFocusRef,
  activeKey,
  restoreFocusOnUnmount = true,
}: UseDialogFocusOptions): void {
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Capture previously focused element on mount and restore on unmount if still needed
  useEffect(() => {
    const container = containerRef.current;
    const active = document.activeElement;
    previousFocusRef.current =
      active instanceof HTMLElement && active !== document.body ? active : null;

    return () => {
      if (!restoreFocusOnUnmount) return;
      const currentActive = document.activeElement;
      const needsRestore =
        !currentActive ||
        currentActive === document.body ||
        (container !== null && container.contains(currentActive));

      if (needsRestore && previousFocusRef.current?.isConnected) {
        previousFocusRef.current.focus({ preventScroll: true });
      }
    };
  }, [containerRef, restoreFocusOnUnmount]);

  // Keep focus inside the dialog on mount and after content/control updates
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const active = document.activeElement;
    const isFocusInside =
      active instanceof HTMLElement &&
      active !== document.body &&
      container.contains(active) &&
      !active.hasAttribute("disabled") &&
      isElementVisible(active);

    if (!isFocusInside) {
      const preferred = initialFocusRef?.current;
      const target =
        preferred && isElementVisible(preferred)
          ? preferred
          : getVisibleFocusables(container)[0];
      target?.focus({ preventScroll: true });
    }
  }, [containerRef, initialFocusRef, activeKey]);

  // Dynamic Tab / Shift+Tab focus trap over currently visible focusable controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;

      const container = containerRef.current;
      if (!container) return;

      const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      if (!active || !container.contains(active)) return;

      const focusables = getVisibleFocusables(container);
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }

      const activeIndex = focusables.indexOf(active);

      e.preventDefault();

      if (e.shiftKey) {
        const prevIndex = activeIndex <= 0 ? focusables.length - 1 : activeIndex - 1;
        focusables[prevIndex].focus();
      } else {
        const nextIndex =
          activeIndex === -1 || activeIndex === focusables.length - 1 ? 0 : activeIndex + 1;
        focusables[nextIndex].focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [containerRef]);
}
