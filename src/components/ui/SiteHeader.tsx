"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useScrollSpy } from "@/hooks/useScrollSpy";
import { useScrollLock } from "@/hooks/useScrollLock";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const getScrollBehavior = (): ScrollBehavior =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "auto"
    : "smooth";

export const NAV_ITEMS = [
  { id: "hero", label: "Home" },
  { id: "philosophy", label: "Philosophy" },
  { id: "menu", label: "The Menu" },
  { id: "roots", label: "Our Roots" },
  { id: "dimensions", label: "Analysis" },
  { id: "flavor-map", label: "Flavor Map" },
  { id: "spirits", label: "Spirits" },
  { id: "techniques", label: "Techniques" },
  { id: "rnd", label: "R&D Lab" },
  { id: "inspiration", label: "Influences" },
] as const;

const NAV_ITEM_IDS = NAV_ITEMS.map((item) => item.id);

export const SiteHeader = () => {
  const activeSection = useScrollSpy(NAV_ITEM_IDS);
  const [mobileOpen, setMobileOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollTargetRef = useRef<string | null>(null);

  // Lock background scroll while the mobile navigation dialog is open.
  // Declared before the pending-scroll effect so its cleanup unlocks document.body
  // before scrollIntoView runs when a mobile nav link is selected.
  useScrollLock(mobileOpen);

  const closeMobileMenu = useCallback((restoreFocus: boolean) => {
    setMobileOpen(false);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const getFocusables = () =>
      Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));

    const focusables = getFocusables();
    const activeButton = dialog.querySelector<HTMLElement>(
      'button[aria-current="location"]'
    );
    (activeButton ?? focusables[0])?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeMobileMenu(true);
        return;
      }

      if (e.key === "Tab") {
        const items = getFocusables();
        if (items.length === 0) {
          e.preventDefault();
          return;
        }
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (e.shiftKey) {
          if (active === first || !dialog.contains(active)) {
            e.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialog.contains(active)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, closeMobileMenu]);

  useEffect(() => {
    if (!mobileOpen) return;
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }

    const mediaQuery = window.matchMedia("(min-width: 1024px)");
    const onMediaChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        closeMobileMenu(false);
      }
    };

    mediaQuery.addEventListener("change", onMediaChange);
    return () => mediaQuery.removeEventListener("change", onMediaChange);
  }, [mobileOpen, closeMobileMenu]);

  useEffect(() => {
    if (mobileOpen) {
      pendingScrollTargetRef.current = null;
      return;
    }
    if (!pendingScrollTargetRef.current) return;
    const targetId = pendingScrollTargetRef.current;
    pendingScrollTargetRef.current = null;

    const el = document.getElementById(targetId);
    if (!el) return;

    el.scrollIntoView({ behavior: getScrollBehavior() });
    el.focus({ preventScroll: true });
  }, [mobileOpen]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;

    if (mobileOpen) {
      pendingScrollTargetRef.current = id;
      closeMobileMenu(false);
    } else {
      el.scrollIntoView({ behavior: getScrollBehavior() });
    }
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-cream/90 backdrop-blur-sm border-b border-border/50 pt-[env(safe-area-inset-top)]">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-12 lg:h-14">
          <button
            type="button"
            onClick={() => scrollTo("hero")}
            aria-label="El Campo — Back to top"
            className="flex items-center gap-2.5 group shrink-0 py-1 pr-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber"
          >
            <span aria-hidden="true" className="w-7 h-7 rounded-full bg-amber/10 border border-amber/25 flex items-center justify-center text-amber transition-colors group-hover:bg-amber/15">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10ZM2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
              </svg>
            </span>
            <span className="font-serif text-lg lg:text-xl font-medium tracking-tight text-text-primary">El Campo</span>
          </button>

          {/* Desktop nav */}
          <div className="hidden lg:flex items-center h-14 gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                onClick={() => scrollTo(item.id)}
                className={`relative px-3 py-2 text-sm transition-colors duration-200 rounded-md ${
                  activeSection === item.id
                    ? "text-amber font-medium"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {item.label}
                {activeSection === item.id && (
                  <motion.div
                    layoutId="activeSection"
                    className="absolute bottom-0 left-3 right-3 h-0.5 bg-amber rounded-full"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Mobile nav trigger */}
          <div className="flex lg:hidden items-center h-12">
            <button
              ref={triggerRef}
              onClick={() => {
                if (mobileOpen) {
                  closeMobileMenu(true);
                } else {
                  setMobileOpen(true);
                }
              }}
              className="p-2.5 rounded-md text-text-secondary hover:text-text-primary hover:bg-cream-dark active:bg-border/60 active:scale-95 transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-dialog"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                {mobileOpen ? (
                  <path d="M6 6l12 12M6 18L18 6" />
                ) : (
                  <path d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            ref={dialogRef}
            id="mobile-nav-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => {
              if (!(e.target instanceof Element) || !e.target.closest("button")) {
                closeMobileMenu(true);
              }
            }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-cream/95 backdrop-blur-md lg:hidden pb-[env(safe-area-inset-bottom)]"
          >
            <nav
              aria-label="Mobile navigation"
              className="flex flex-col items-center justify-center gap-6"
            >
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  aria-current={activeSection === item.id ? "location" : undefined}
                  className={`text-xl rounded-md px-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
                    activeSection === item.id
                      ? "text-amber font-serif font-semibold"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
