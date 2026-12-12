"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useScrollSpy } from "@/hooks/useScrollSpy";
import { useTheme, type ThemeMode } from "@/hooks/useTheme";

const NAV_ITEMS = [
  { id: "hero", label: "Home" },
  { id: "philosophy", label: "Philosophy" },
  { id: "menu", label: "The Menu" },
  { id: "dimensions", label: "Analysis" },
  { id: "flavor-map", label: "Flavor Map" },
  { id: "spirits", label: "Spirits" },
  { id: "roots", label: "Our Roots" },
  { id: "techniques", label: "Techniques" },
  { id: "rnd", label: "R&D Lab" },
];

const THEME_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "system", label: "System" },
  { value: "dark", label: "Dark" },
];

const ThemeIcon = ({ mode }: { mode: ThemeMode }) => {
  if (mode === "light") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </svg>
    );
  }
  if (mode === "dark") {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      </svg>
    );
  }
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  );
};

const ThemeToggle = ({ showLabels = false }: { showLabels?: boolean }) => {
  const { theme, mounted, setTheme } = useTheme();
  const activeTheme = mounted ? theme : "system";

  return (
    <div
      role="group"
      aria-label="Color theme"
      className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-surface-elevated border border-border"
    >
      {THEME_OPTIONS.map((option) => {
        const isActive = activeTheme === option.value;
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => setTheme(option.value)}
            aria-label={`${option.label} theme`}
            aria-pressed={isActive}
            title={`${option.label} theme`}
            className={`inline-flex items-center gap-1.5 rounded-md transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber/50 ${
              showLabels ? "px-3 py-1.5 text-sm font-medium" : "p-1.5"
            } ${
              isActive
                ? "bg-surface text-amber shadow-xs"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <ThemeIcon mode={option.value} />
            {showLabels && <span>{option.label}</span>}
          </button>
        );
      })}
    </div>
  );
};

export const SiteHeader = () => {
  const activeSection = useScrollSpy(NAV_ITEMS.map((item) => item.id));
  const [mobileOpen, setMobileOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
      setMobileOpen(false);
    }
  };

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-sm border-b border-border/60 pt-[env(safe-area-inset-top)]">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Desktop nav */}
          <div className="hidden lg:flex items-center justify-between h-14 gap-4">
            <div className="flex items-center gap-1">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  className={`relative px-3 py-2 text-sm transition-colors duration-200 rounded-md cursor-pointer ${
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
            <ThemeToggle />
          </div>

          {/* Mobile nav trigger */}
          <div className="flex lg:hidden items-center justify-between h-12">
            <span className="font-serif text-lg text-text-primary">Menu</span>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <button
                ref={triggerRef}
                onClick={() => setMobileOpen(!mobileOpen)}
                className="p-2.5 text-text-secondary hover:text-text-primary transition-colors"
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
          </div>
        </nav>
      </header>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Menu navigation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-40 bg-background/95 backdrop-blur-md lg:hidden pb-[env(safe-area-inset-bottom)]"
          >
            <nav className="flex flex-col items-center justify-center h-full gap-6">
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  onClick={() => scrollTo(item.id)}
                  className={`text-xl transition-colors ${
                    activeSection === item.id
                      ? "text-amber font-serif font-semibold"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-4 border-t border-border">
                <ThemeToggle showLabels />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
