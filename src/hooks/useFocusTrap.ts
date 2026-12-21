"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

export interface UseFocusTrapOptions {
  /** Whether the focus trap is currently active. */
  active: boolean;
  /** Container element that traps keyboard focus. */
  containerRef: RefObject<HTMLElement | null>;
  /** Optional trigger element to restore focus to when the trap deactivates. */
  triggerRef?: RefObject<HTMLElement | null>;
  /** Optional element inside the container to focus initially. */
  initialFocusRef?: RefObject<HTMLElement | null>;
  /** Optional callback invoked when the user presses Escape. */
  onEscape?: () => void;
  /** CSS selector for background landmarks to mark inert while active. */
  inertSelector?: string;
  /** Optional ref checked during cleanup; when false, skips restoring focus. */
  shouldRestoreFocusRef?: RefObject<boolean>;
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter((el) => {
    if (el.hasAttribute("disabled") || el.getAttribute("aria-hidden") === "true") {
      return false;
    }
    if (el.closest("[hidden], [inert]")) {
      return false;
    }
    return true;
  });
}

export const useFocusTrap = ({
  active,
  containerRef,
  triggerRef,
  initialFocusRef,
  onEscape,
  inertSelector = "header, main, footer",
  shouldRestoreFocusRef,
}: UseFocusTrapOptions): void => {
  const onEscapeRef = useRef(onEscape);

  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  useEffect(() => {
    if (!active) return;

    const container = containerRef.current;
    if (!container) return;

    const triggerEl = triggerRef?.current ?? null;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    // Mark background landmarks inert (excluding ancestors/descendants of the dialog)
    const inertedElements: HTMLElement[] = [];
    if (inertSelector) {
      const candidates = document.querySelectorAll<HTMLElement>(inertSelector);
      candidates.forEach((el) => {
        if (el === container || container.contains(el) || el.contains(container)) {
          return;
        }
        if (!el.hasAttribute("inert") && !el.inert) {
          el.inert = true;
          el.setAttribute("inert", "");
          inertedElements.push(el);
        }
      });
    }

    // Move initial focus inside the dialog container
    const initialTarget =
      initialFocusRef?.current && container.contains(initialFocusRef.current)
        ? initialFocusRef.current
        : getFocusableElements(container)[0] ?? container;

    initialTarget.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onEscapeRef.current?.();
        return;
      }

      if (event.key !== "Tab") return;

      const focusables = getFocusableElements(container);
      if (focusables.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const current = document.activeElement as HTMLElement | null;

      if (event.shiftKey) {
        if (!current || !container.contains(current) || current === first) {
          event.preventDefault();
          last.focus();
        }
      } else {
        if (!current || !container.contains(current) || current === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    const shouldRestoreFocus = () => shouldRestoreFocusRef?.current !== false;

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);

      // Restore inert state BEFORE returning focus so triggerRef inside <header> is focusable
      inertedElements.forEach((el) => {
        el.inert = false;
        el.removeAttribute("inert");
      });

      if (shouldRestoreFocus()) {
        const restoreTarget = triggerEl ?? previouslyFocused;
        restoreTarget?.focus({ preventScroll: true });
      }
    };
  }, [active, containerRef, triggerRef, initialFocusRef, inertSelector, shouldRestoreFocusRef]);
};
