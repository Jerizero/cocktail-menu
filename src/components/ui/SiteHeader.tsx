"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu, X } from "@/components/ui/Icons";
import { useScrollSpy } from "@/hooks/useScrollSpy";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { useScrollLock } from "@/hooks/useScrollLock";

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
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const pendingScrollTargetRef = useRef<string | null>(null);
  const shouldRestoreFocusRef = useRef(true);

  const openMobileMenu = useCallback(() => {
    shouldRestoreFocusRef.current = true;
    setMobileOpen(true);
  }, []);

  const closeMobileMenu = useCallback((restoreFocus = true) => {
    shouldRestoreFocusRef.current = restoreFocus;
    setMobileOpen(false);
  }, []);

  const handleEscape = useCallback(() => {
    closeMobileMenu(true);
  }, [closeMobileMenu]);

  useEffect(() => {
    if (!mobileOpen || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = (e?: MediaQueryListEvent) => {
      const matches = typeof e?.matches === "boolean" ? e.matches : mq.matches;
      if (matches) {
        closeMobileMenu(false);
      }
    };
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [mobileOpen, closeMobileMenu]);

  // Lock background scroll while the mobile navigation dialog is open.
  // Declared before the pending-scroll effect so its cleanup unlocks document.body
  // before scrollIntoView runs when a mobile nav link is selected.
  useScrollLock(mobileOpen);
  useFocusTrap({
    active: mobileOpen,
    containerRef: dialogRef,
    triggerRef,
    initialFocusRef: closeButtonRef,
    onEscape: handleEscape,
    shouldRestoreFocusRef,
  });

  useEffect(() => {
    if (mobileOpen) {
      pendingScrollTargetRef.current = null;
      return;
    }
    const targetId = pendingScrollTargetRef.current;
    if (!targetId) return;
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
        <nav
          aria-label="Primary navigation"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-12 lg:h-14"
        >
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
                type="button"
                onClick={() => scrollTo(item.id)}
                aria-current={activeSection === item.id ? "location" : undefined}
                className={`relative px-3 py-2 text-sm transition-colors duration-200 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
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
              type="button"
              onClick={openMobileMenu}
              className="p-2.5 rounded-md text-text-secondary hover:text-text-primary hover:bg-cream-dark active:bg-border/60 active:scale-95 transition-[color,background-color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
              aria-label="Open menu"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-dialog"
            >
              <Menu className="w-6 h-6" strokeWidth={1.75} aria-hidden="true" />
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
            className="fixed inset-0 z-[60] flex flex-col bg-cream/95 backdrop-blur-md lg:hidden pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]"
          >
            <div className="flex items-center justify-between h-12 px-4 sm:px-6 border-b border-border/50">
              <span className="font-serif text-lg text-text-primary">Menu</span>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => closeMobileMenu(true)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-cream/80 text-text-primary hover:bg-cream-dark transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-cream"
              >
                <X className="w-[18px] h-[18px]" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <nav
              aria-label="Mobile navigation"
              className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-8 overflow-y-auto"
            >
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollTo(item.id)}
                  aria-current={activeSection === item.id ? "location" : undefined}
                  className={`transition-colors rounded-md px-3 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-cream ${
                    activeSection === item.id
                      ? "text-2xl text-amber font-serif font-semibold"
                      : "text-lg text-text-secondary hover:text-text-primary"
                  }`}
                >
                  <span
                    className={
                      activeSection === item.id
                        ? "border-b border-amber/60 pb-0.5"
                        : undefined
                    }
                  >
                    {item.label}
                  </span>
                </button>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
