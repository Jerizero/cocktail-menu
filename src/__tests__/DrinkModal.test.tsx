import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { MenuSection } from "@/components/sections/MenuSection";
import { DrinkNavigationProvider, useDrinkNavigation } from "@/hooks/useDrinkNavigation";
import { drinks } from "@/data/drinks";

// Mock framer-motion to avoid animation timing issues in jsdom
vi.mock("framer-motion", async (importOriginal) => {
  const actual = await importOriginal<typeof import("framer-motion")>();
  const React = await import("react");
  const cache = new Map<string, React.ForwardRefExoticComponent<Record<string, unknown> & React.RefAttributes<HTMLElement>>>();
  const motionProxy = new Proxy(
    {},
    {
      get: (_target, prop: string) => {
        if (!cache.has(prop)) {
          const Component = React.forwardRef<HTMLElement, Record<string, unknown>>(
            ({ children, initial, animate, exit, transition, variants, custom, whileInView, whileHover, whileTap, viewport, layoutId, ...rest }, ref) => {
              void initial;
              void animate;
              void exit;
              void transition;
              void variants;
              void custom;
              void whileInView;
              void whileHover;
              void whileTap;
              void viewport;
              void layoutId;
              return React.createElement(prop, { ...rest, ref }, children as React.ReactNode);
            }
          );
          Component.displayName = `motion.${prop}`;
          cache.set(prop, Component);
        }
        return cache.get(prop);
      },
    }
  );
  return {
    ...actual,
    motion: motionProxy,
    AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    useInView: () => true,
  };
});

// jsdom doesn't implement scrollTo, scrollIntoView, or matchMedia
beforeEach(() => {
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  vi.useRealTimers();
});

const aperitivos = drinks.filter((d) => d.category === "aperitivos");

describe("DrinkModal", () => {
  it("renders dialog wrapper containing Close, scrollable recipe region, Previous, and Next with valid heading hierarchy and hidden icon SVGs", () => {
    const drink = aperitivos[1];
    render(
      <DrinkModal
        drink={drink}
        onClose={vi.fn()}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        hasPrev={true}
        hasNext={true}
        currentIndex={1}
        totalCount={aperitivos.length}
      />
    );

    const dialog = screen.getByRole("dialog", { name: drink.name });
    expect(dialog).toHaveAttribute("aria-modal", "true");

    // Close, scrollable recipe region, and nav buttons are all inside the dialog
    const closeBtn = screen.getByRole("button", { name: "Close" });
    const recipeRegion = screen.getByRole("region", { name: `${drink.name} recipe details` });
    const prevButtons = screen.getAllByRole("button", { name: "Previous drink" });
    const nextButtons = screen.getAllByRole("button", { name: "Next drink" });

    expect(dialog.contains(closeBtn)).toBe(true);
    expect(dialog.contains(recipeRegion)).toBe(true);
    expect(recipeRegion).toHaveAttribute("tabindex", "0");
    expect(prevButtons.length).toBeGreaterThanOrEqual(1);
    expect(nextButtons.length).toBeGreaterThanOrEqual(1);
    prevButtons.forEach((btn) => expect(dialog.contains(btn)).toBe(true));
    nextButtons.forEach((btn) => expect(dialog.contains(btn)).toBe(true));

    // Heading hierarchy: h2 followed by h3, zero h4
    expect(dialog.querySelectorAll("h2")).toHaveLength(1);
    expect(dialog.querySelectorAll("h3").length).toBeGreaterThanOrEqual(4);
    expect(dialog.querySelectorAll("h4")).toHaveLength(0);

    // All button SVGs have aria-hidden="true" and focusable="false"
    const buttonSvgs = dialog.querySelectorAll("button svg");
    expect(buttonSvgs.length).toBeGreaterThanOrEqual(3);
    buttonSvgs.forEach((svg) => {
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("focusable", "false");
    });

    // "Swipe to browse" hint is removed and position counter is shown
    expect(screen.queryByText(/swipe to browse/i)).not.toBeInTheDocument();
    expect(screen.getByText(`2 / ${aperitivos.length}`)).toBeInTheDocument();
  });

  it("preserves focus on Next button across drink transitions and announces the new drink", () => {
    const onNext = vi.fn();
    const { rerender } = render(
      <DrinkModal
        drink={aperitivos[0]}
        onClose={vi.fn()}
        onPrev={vi.fn()}
        onNext={onNext}
        hasPrev={false}
        hasNext={true}
        currentIndex={0}
        totalCount={aperitivos.length}
      />
    );

    const closeBtn = screen.getByRole("button", { name: "Close" });
    expect(document.activeElement).toBe(closeBtn);

    const nextBtn = screen.getAllByRole("button", { name: "Next drink" })[0];
    nextBtn.focus();
    expect(document.activeElement).toBe(nextBtn);

    // Transition to second drink
    rerender(
      <DrinkModal
        drink={aperitivos[1]}
        onClose={vi.fn()}
        onPrev={vi.fn()}
        onNext={onNext}
        hasPrev={true}
        hasNext={true}
        currentIndex={1}
        totalCount={aperitivos.length}
      />
    );

    // Focus stays on Next button rather than resetting to Close
    expect(document.activeElement).toBe(nextBtn);

    // Live region announces the new drink name and position
    const liveRegion = document.querySelector('[aria-live="polite"]');
    expect(liveRegion).toHaveTextContent(`${aperitivos[1].name}, 2 of ${aperitivos.length}`);
  });

  it("wraps Tab and Shift+Tab within visible focusable elements inside the dialog", () => {
    render(
      <DrinkModal
        drink={aperitivos[1]}
        onClose={vi.fn()}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        hasPrev={true}
        hasNext={true}
        currentIndex={1}
        totalCount={aperitivos.length}
      />
    );

    const closeBtn = screen.getByRole("button", { name: "Close" });
    const nextButtons = screen.getAllByRole("button", { name: "Next drink" });
    const lastFocusable = nextButtons[nextButtons.length - 1];

    expect(document.activeElement).toBe(closeBtn);

    // Shift+Tab from first wraps to last
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(lastFocusable);

    // Tab from last wraps back to first (Close)
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(closeBtn);
  });

  it("recovers focus inside the dialog if the focused nav button becomes disabled at a boundary", () => {
    const lastIdx = aperitivos.length - 1;
    const { rerender } = render(
      <DrinkModal
        drink={aperitivos[lastIdx - 1]}
        onClose={vi.fn()}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        hasPrev={true}
        hasNext={true}
        currentIndex={lastIdx - 1}
        totalCount={aperitivos.length}
      />
    );

    const mobileNextBtn = screen.getAllByRole("button", { name: "Next drink" })[0];
    mobileNextBtn.focus();
    expect(document.activeElement).toBe(mobileNextBtn);

    // Move to last drink so Next becomes disabled
    rerender(
      <DrinkModal
        drink={aperitivos[lastIdx]}
        onClose={vi.fn()}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        hasPrev={true}
        hasNext={false}
        currentIndex={lastIdx}
        totalCount={aperitivos.length}
      />
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect((document.activeElement as HTMLButtonElement).disabled).toBeFalsy();
  });
});

describe("MenuSection focus capture and restoration", () => {
  it("restores focus to the triggering DrinkCard button on Escape and Close click", () => {
    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    const firstDrink = aperitivos[0];
    const cardButton = screen.getByRole("button", {
      name: new RegExp(firstDrink.name, "i"),
    });

    cardButton.focus();
    fireEvent.click(cardButton);

    expect(screen.getByRole("dialog", { name: firstDrink.name })).toBeInTheDocument();

    // Press Escape -> focus returns to triggering card button
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(cardButton);

    // Reopen and click Close button -> focus returns to triggering card button
    fireEvent.click(cardButton);
    const closeBtn = screen.getByRole("button", { name: "Close" });
    fireEvent.click(closeBtn);
    expect(document.activeElement).toBe(cardButton);
  });

  it("restores focus to a cross-section trigger button when opened via useDrinkNavigation", () => {
    vi.useFakeTimers();
    const targetDrink = drinks.find((d) => d.category !== "aperitivos") ?? drinks[5];

    const CrossSectionTrigger = () => {
      const { openDrinkModal } = useDrinkNavigation();
      return (
        <button type="button" onClick={() => openDrinkModal(targetDrink.id)}>
          Open Featured Drink
        </button>
      );
    };

    render(
      <DrinkNavigationProvider>
        <CrossSectionTrigger />
        <MenuSection />
      </DrinkNavigationProvider>
    );

    const triggerBtn = screen.getByRole("button", { name: "Open Featured Drink" });
    triggerBtn.focus();
    fireEvent.click(triggerBtn);

    act(() => {
      vi.advanceTimersByTime(150);
    });

    expect(screen.getByRole("dialog", { name: targetDrink.name })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(triggerBtn);
  });
});
