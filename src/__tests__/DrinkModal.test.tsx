import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within, fireEvent, act, waitFor } from "@testing-library/react";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { MenuSection } from "@/components/sections/MenuSection";
import { DrinkNavigationProvider, useDrinkNavigation } from "@/hooks/useDrinkNavigation";
import { drinks } from "@/data/drinks";
import type { Drink } from "@/data/types";

const MOTION_PROPS = new Set(["initial", "animate", "exit", "transition", "variants", "custom", "whileInView", "whileHover", "whileTap", "viewport", "layoutId"]);

let mockIsPresent = true;
let holdExit = false;

vi.mock("framer-motion", async (importOriginal) => {
  const actual = await importOriginal<typeof import("framer-motion")>();
  const React = await import("react");
  const cache = new Map<string, React.ForwardRefExoticComponent<Record<string, unknown> & React.RefAttributes<HTMLElement>>>();
  const motion = new Proxy({}, {
    get: (_t, prop: string) => {
      if (!cache.has(prop)) {
        const Comp = React.forwardRef<HTMLElement, Record<string, unknown>>((props, ref) => {
          const clean = Object.fromEntries(Object.entries(props).filter(([k]) => !MOTION_PROPS.has(k) && k !== "children"));
          return React.createElement(prop, { ...clean, ref }, props.children as React.ReactNode);
        });
        Comp.displayName = `motion.${prop}`;
        cache.set(prop, Comp);
      }
      return cache.get(prop);
    },
  });
  const AnimatePresence = ({ children }: { children: React.ReactNode }) => {
    const [held, setHeld] = React.useState<React.ReactNode>(null);
    if (children && children !== held) setHeld(children);
    return <>{children || (holdExit ? held : null)}</>;
  };
  return { ...actual, motion, AnimatePresence, useInView: () => true, useIsPresent: () => mockIsPresent };
});

beforeEach(() => {
  mockIsPresent = true;
  holdExit = false;
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = vi.fn();
  class MockIntersectionObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
  Object.defineProperty(globalThis, "IntersectionObserver", {
    writable: true,
    value: MockIntersectionObserver,
  });
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
  window.history.replaceState(null, "", "/");
});

afterEach(() => {
  vi.useRealTimers();
});

const aperitivos = drinks.filter((d) => d.category === "aperitivos");

const modalProps = (overrides: Partial<React.ComponentProps<typeof DrinkModal>> = {}): React.ComponentProps<typeof DrinkModal> => ({
  drink: aperitivos[1],
  onClose: vi.fn(),
  onPrev: vi.fn(),
  onNext: vi.fn(),
  hasPrev: true,
  hasNext: true,
  currentIndex: 1,
  totalCount: aperitivos.length,
  ...overrides,
});

describe("DrinkModal", () => {
  it("renders dialog wrapper containing Close, scrollable recipe region, Previous, and Next with valid heading hierarchy and hidden icon SVGs", () => {
    const drink = aperitivos[1];
    render(<DrinkModal {...modalProps({ drink })} />);

    const dialog = screen.getByRole("dialog", { name: drink.name });
    expect(dialog).toHaveAttribute("aria-modal", "true");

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

    expect(screen.queryByText(/swipe to browse/i)).not.toBeInTheDocument();
    expect(screen.getByText(`2 / ${aperitivos.length}`)).toBeInTheDocument();
  });

  it("preserves focus on Next button across drink transitions and announces the new drink", () => {
    const { rerender } = render(<DrinkModal {...modalProps({ drink: aperitivos[0], hasPrev: false, currentIndex: 0 })} />);

    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close" }));
    const nextBtn = screen.getAllByRole("button", { name: "Next drink" })[0];
    nextBtn.focus();
    expect(document.activeElement).toBe(nextBtn);

    rerender(<DrinkModal {...modalProps({ drink: aperitivos[1], hasPrev: true, currentIndex: 1 })} />);
    expect(document.activeElement).toBe(nextBtn);
    expect(document.querySelector('[aria-live="polite"]')).toHaveTextContent(`${aperitivos[1].name}, 2 of ${aperitivos.length}`);
  });

  it("wraps Tab and Shift+Tab within visible focusable elements inside the dialog", () => {
    render(<DrinkModal {...modalProps()} />);

    const closeBtn = screen.getByRole("button", { name: "Close" });
    const nextButtons = screen.getAllByRole("button", { name: "Next drink" });
    const lastFocusable = nextButtons[nextButtons.length - 1];

    expect(document.activeElement).toBe(closeBtn);
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(lastFocusable);
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(closeBtn);
  });

  it("does not steal Tab when focus is outside the dialog and calls onRestoreFocus on unmount", () => {
    const onRestoreFocus = vi.fn();
    const { unmount } = render(
      <div>
        <button type="button">Outside trigger</button>
        <DrinkModal {...modalProps({ onRestoreFocus })} />
      </div>
    );

    const outsideButton = screen.getByRole("button", { name: "Outside trigger" });
    outsideButton.focus();
    expect(document.activeElement).toBe(outsideButton);

    for (const shiftKey of [false, true]) {
      const event = new KeyboardEvent("keydown", { key: "Tab", shiftKey, bubbles: true, cancelable: true });
      document.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
      expect(document.activeElement).toBe(outsideButton);
    }

    expect(onRestoreFocus).not.toHaveBeenCalled();
    unmount();
    expect(onRestoreFocus).toHaveBeenCalledTimes(1);
  });

  it("recovers focus inside the dialog if the focused nav button becomes disabled at a boundary", () => {
    const lastIdx = aperitivos.length - 1;
    const { rerender } = render(<DrinkModal {...modalProps({ drink: aperitivos[lastIdx - 1], currentIndex: lastIdx - 1 })} />);

    const mobileNextBtn = screen.getAllByRole("button", { name: "Next drink" })[0];
    mobileNextBtn.focus();
    expect(document.activeElement).toBe(mobileNextBtn);

    rerender(<DrinkModal {...modalProps({ drink: aperitivos[lastIdx], hasNext: false, currentIndex: lastIdx })} />);
    const dialog = screen.getByRole("dialog");
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect((document.activeElement as HTMLButtonElement).disabled).toBeFalsy();
  });

  it("keeps safe-area bottom padding on the scroll body when the mobile footer is not rendered", () => {
    const { rerender } = render(
      <DrinkModal drink={aperitivos[0]} onClose={vi.fn()} hasPrev={false} hasNext={false} currentIndex={0} totalCount={1} />
    );

    const dialog = screen.getByRole("dialog", { name: aperitivos[0].name });
    const scrollBody = screen.getByRole("region", { name: `${aperitivos[0].name} recipe details` });
    expect(dialog.querySelector("footer")).toBeNull();
    expect(scrollBody.className.split(/\s+/)).toContain("pb-[env(safe-area-inset-bottom)]");

    rerender(<DrinkModal {...modalProps({ drink: aperitivos[0], hasPrev: false, hasNext: true, currentIndex: 0 })} />);
    const footer = dialog.querySelector("footer");
    expect(footer).not.toBeNull();
    expect(footer?.className).toContain("pb-[calc(0.75rem+env(safe-area-inset-bottom))]");
    expect(scrollBody.className.split(/\s+/)).toContain("md:pb-[env(safe-area-inset-bottom)]");
    expect(scrollBody.className.split(/\s+/)).not.toContain("pb-[env(safe-area-inset-bottom)]");
  });

  it("re-traps Tab when focus drops to document.body while open, and omits footer when nav callbacks are missing", () => {
    render(<DrinkModal drink={aperitivos[0]} onClose={vi.fn()} hasPrev={true} hasNext={true} />);
    const dialog = screen.getByRole("dialog", { name: aperitivos[0].name });
    expect(dialog.querySelector("footer")).toBeNull();
    expect(screen.getByRole("region", { name: `${aperitivos[0].name} recipe details` }).className.split(/\s+/)).toContain("pb-[env(safe-area-inset-bottom)]");

    const closeBtn = screen.getByRole("button", { name: "Close" });
    closeBtn.blur();
    expect(document.activeElement).toBe(document.body);
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(closeBtn);
  });

  it("marks exiting modal inert, keeps scroll locked and Tab trapped until unmount, and re-focuses Close if reopened", () => {
    const onClose = vi.fn();
    const { rerender, container, unmount } = render(<DrinkModal {...modalProps({ onClose })} />);
    const closeBtn = screen.getByRole("button", { name: "Close" });
    expect(document.activeElement).toBe(closeBtn);
    expect(document.body.style.position).toBe("fixed");

    mockIsPresent = false;
    rerender(<DrinkModal {...modalProps({ onClose })} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute("inert");
    expect(document.body.style.position).toBe("fixed");
    const exitTab = new KeyboardEvent("keydown", { key: "Tab", bubbles: true, cancelable: true });
    document.dispatchEvent(exitTab);
    expect(exitTab.defaultPrevented).toBe(true);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();

    closeBtn.blur();
    mockIsPresent = true;
    rerender(<DrinkModal {...modalProps({ onClose })} />);
    expect(screen.getByRole("dialog", { name: aperitivos[1].name })).toBeInTheDocument();
    expect(document.activeElement).toBe(closeBtn);

    unmount();
    expect(document.body.style.position).toBe("");
  });
});

describe("MenuSection focus capture and restoration", () => {
  it("restores focus to the triggering DrinkCard button on Escape and Close click", async () => {
    render(<DrinkNavigationProvider><MenuSection /></DrinkNavigationProvider>);

    const firstDrink = aperitivos[0];
    const cardButton = screen.getByRole("button", { name: new RegExp(firstDrink.name, "i") });
    cardButton.focus();
    fireEvent.click(cardButton);
    expect(screen.getByRole("dialog", { name: firstDrink.name })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(cardButton);

    fireEvent.click(cardButton);
    const closeBtn = screen.getByRole("button", { name: "Close" });
    expect(document.activeElement).toBe(closeBtn);
    const activeSpy = vi.spyOn(document, "activeElement", "get").mockReturnValue(closeBtn);
    const connectedSpy = vi.spyOn(closeBtn, "isConnected", "get").mockReturnValue(true);
    try {
      fireEvent.click(closeBtn);
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    } finally {
      activeSpy.mockRestore();
      connectedSpy.mockRestore();
    }
    expect(document.activeElement).toBe(cardButton);
  });

  it("restores focus to the original DrinkCard after navigating Next/Previous and closing", async () => {
    render(<DrinkNavigationProvider><MenuSection /></DrinkNavigationProvider>);

    const cardButton = screen.getByRole("button", { name: new RegExp(aperitivos[0].name, "i") });
    cardButton.focus();
    fireEvent.click(cardButton);
    expect(screen.getByRole("dialog", { name: aperitivos[0].name })).toBeInTheDocument();

    const nextBtn = screen.getAllByRole("button", { name: "Next drink" })[0];
    nextBtn.focus();
    fireEvent.click(nextBtn);
    expect(screen.getByRole("dialog", { name: aperitivos[1].name })).toBeInTheDocument();

    const prevBtn = screen.getAllByRole("button", { name: "Previous drink" })[0];
    prevBtn.focus();
    fireEvent.click(prevBtn);
    expect(screen.getByRole("dialog", { name: aperitivos[0].name })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(cardButton);
  });

  it("restores focus to a cross-section trigger button when opened via useDrinkNavigation", () => {
    vi.useFakeTimers();
    const targetDrink = drinks.find((d) => d.category !== "aperitivos") ?? drinks[5];
    const CrossSectionTrigger = () => {
      const { openDrinkModal } = useDrinkNavigation();
      return <button type="button" onClick={() => openDrinkModal(targetDrink.id)}>Open Featured Drink</button>;
    };

    render(<DrinkNavigationProvider><CrossSectionTrigger /><MenuSection /></DrinkNavigationProvider>);
    const triggerBtn = screen.getByRole("button", { name: "Open Featured Drink" });
    triggerBtn.focus();
    fireEvent.click(triggerBtn);
    act(() => { vi.advanceTimersByTime(150); });

    expect(screen.getByRole("dialog", { name: targetDrink.name })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    act(() => { vi.advanceTimersByTime(50); });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(triggerBtn);
  });

  it("does not pull focus back to the original card if user focuses another control during exit", async () => {
    holdExit = true;
    const { rerender } = render(<DrinkNavigationProvider><MenuSection /></DrinkNavigationProvider>);
    const cardButton = screen.getByRole("button", { name: new RegExp(aperitivos[0].name, "i") });
    cardButton.focus();
    fireEvent.click(cardButton);
    expect(screen.getByRole("dialog", { name: aperitivos[0].name })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    const otherTab = screen.getByRole("tab", { name: /aperitivos/i });
    otherTab.focus();
    fireEvent.click(otherTab);
    expect(document.activeElement).toBe(otherTab);

    holdExit = false;
    rerender(<DrinkNavigationProvider><MenuSection /></DrinkNavigationProvider>);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(document.activeElement).toBe(otherTab);
  });
});

afterEach(() => {
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
});

describe("DrinkModal instructions", () => {
  it("renders numbered preparation steps for every drink in the menu", () => {
    let totalSteps = 0;

    for (const drink of drinks) {
      const { unmount } = render(
        <DrinkModal drink={drink} onClose={vi.fn()} />
      );

      const heading = screen.getByRole("heading", { name: "Instructions" });
      expect(heading).toBeInTheDocument();

      const section = heading.closest("div");
      expect(section).not.toBeNull();

      const list = within(section!).getByRole("list");
      expect(list.tagName).toBe("OL");

      const items = within(list).getAllByRole("listitem");
      const expectedSteps = drink.instructions ?? [];
      expect(items).toHaveLength(expectedSteps.length);

      expectedSteps.forEach((step, idx) => {
        expect(items[idx]).toHaveTextContent(`${idx + 1}.`);
        expect(items[idx]).toHaveTextContent(step);
      });

      totalSteps += expectedSteps.length;
      unmount();
    }

    expect(drinks).toHaveLength(15);
    expect(totalSteps).toBe(63);
  });

  it("renders Sueño Clarificado 7-step instructions between recipe grid and Notes", () => {
    const sueno = drinks.find((d) => d.slug === "sueno-clarificado")!;
    render(<DrinkModal drink={sueno} onClose={vi.fn()} />);

    const instructionsHeading = screen.getByRole("heading", {
      name: "Instructions",
    });
    const notesHeading = screen.getByRole("heading", { name: "Notes" });

    // Instructions should appear before Notes in DOM order
    expect(
      instructionsHeading.compareDocumentPosition(notesHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    const list = within(instructionsHeading.closest("div")!).getByRole("list");
    const items = within(list).getAllByRole("listitem");
    expect(items).toHaveLength(7);
    expect(items[0]).toHaveTextContent("1.");
    expect(items[0]).toHaveTextContent("Make oleo-saccharum");
    expect(items[6]).toHaveTextContent("7.");
    expect(items[6]).toHaveTextContent("Serve over a large ice cube");
  });

  it("omits the Instructions section when drink.instructions is undefined", () => {
    const drinkWithoutInstructions: Drink = {
      ...drinks[0],
      instructions: undefined,
    };

    render(<DrinkModal drink={drinkWithoutInstructions} onClose={vi.fn()} />);

    expect(
      screen.queryByRole("heading", { name: "Instructions" })
    ).not.toBeInTheDocument();
  });

  it("omits the Instructions section when drink.instructions is an empty array", () => {
    const drinkWithEmptyInstructions: Drink = {
      ...drinks[0],
      instructions: [],
    };

    render(
      <DrinkModal drink={drinkWithEmptyInstructions} onClose={vi.fn()} />
    );

    expect(
      screen.queryByRole("heading", { name: "Instructions" })
    ).not.toBeInTheDocument();
  });

  it("preserves keyboard close and navigation behavior", () => {
    const onClose = vi.fn();
    const onPrev = vi.fn();
    const onNext = vi.fn();

    render(
      <DrinkModal
        drink={drinks[1]}
        onClose={onClose}
        onPrev={onPrev}
        onNext={onNext}
        hasPrev={true}
        hasNext={true}
      />
    );

    fireEvent.keyDown(document, { key: "ArrowLeft" });
    expect(onPrev).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: "ArrowRight" });
    expect(onNext).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("DrinkModal", () => {
  it("renders accessible Previous, Next, and Close buttons with Lucide SVG icons", () => {
    const onClose = vi.fn();
    const onPrev = vi.fn();
    const onNext = vi.fn();

    render(
      <DrinkModal
        drink={drinks[0]}
        onClose={onClose}
        onPrev={onPrev}
        onNext={onNext}
        hasPrev={true}
        hasNext={true}
      />,
    );

    const prevButtons = screen.getAllByRole("button", { name: "Previous drink" });
    const nextButtons = screen.getAllByRole("button", { name: "Next drink" });
    const closeButton = screen.getByRole("button", { name: "Close" });

    for (const button of [...prevButtons, ...nextButtons, closeButton]) {
      const svg = button.querySelector("svg");
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("stroke-width", "1.75");
      expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    }

    fireEvent.click(prevButtons[0]);
    expect(onPrev).toHaveBeenCalledTimes(1);

    fireEvent.click(nextButtons[0]);
    expect(onNext).toHaveBeenCalledTimes(1);

    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("omits Previous and Next buttons when navigation is unavailable", () => {
    render(
      <DrinkModal
        drink={drinks[0]}
        onClose={vi.fn()}
        hasPrev={false}
        hasNext={false}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Previous drink" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Next drink" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});

describe("DrinkModal responsive navigation and focus trap", () => {
  const mockMatchMedia = (mobileMatches: boolean) => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("max-width") ? mobileMatches : true,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  };

  it("keeps pb-[env(safe-area-inset-bottom)] on the modal at every breakpoint, including single-item categories", () => {
    mockMatchMedia(true);

    render(
      <DrinkModal
        drink={drinks[0]}
        onClose={vi.fn()}
        hasPrev={false}
        hasNext={false}
      />
    );

    const dialog = screen.getByRole("dialog");
    const scrollBody = within(dialog).getByRole("region", {
      name: `${drinks[0].name} recipe details`,
    });
    expect(scrollBody.className).toContain("pb-[env(safe-area-inset-bottom)]");
    expect(scrollBody.className).not.toContain("md:pb-[env(safe-area-inset-bottom)]");
    expect(within(dialog).queryByRole("button", { name: "Previous drink" })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Next drink" })).not.toBeInTheDocument();
  });

  it("hides mobile sticky nav on desktop and keeps Tab trapped inside the dialog", () => {
    mockMatchMedia(false);

    render(
      <DrinkModal
        drink={drinks[1]}
        onClose={vi.fn()}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        hasPrev={true}
        hasNext={true}
        currentIndex={1}
        totalCount={5}
      />
    );

    const dialog = screen.getByRole("dialog");
    const closeButton = within(dialog).getByRole("button", { name: "Close" });
    const footer = dialog.querySelector("footer");
    expect(footer).not.toBeNull();
    expect(footer!.className).toContain("md:hidden");

    // Simulate desktop breakpoint where md:hidden hides the mobile footer
    footer!.style.display = "none";

    const desktopNextButton = within(dialog)
      .getAllByRole("button", { name: "Next drink" })
      .find((btn) => !footer!.contains(btn));
    expect(desktopNextButton).toBeDefined();

    expect(document.activeElement).toBe(closeButton);

    const shiftTabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(shiftTabEvent);
    expect(shiftTabEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(desktopNextButton);

    const tabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(tabEvent);
    expect(tabEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeButton);
  });

  it("renders mobile sticky nav buttons on mobile and traps Tab across visible enabled controls", () => {
    mockMatchMedia(true);

    render(
      <DrinkModal
        drink={drinks[1]}
        onClose={vi.fn()}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        hasPrev={true}
        hasNext={true}
        currentIndex={1}
        totalCount={5}
      />
    );

    const dialog = screen.getByRole("dialog");
    const closeButton = within(dialog).getByRole("button", { name: "Close" });
    const footer = dialog.querySelector("footer");
    expect(footer).not.toBeNull();

    // Simulate mobile breakpoint where hidden md:flex hides desktop side arrows
    within(dialog)
      .getAllByRole("button", { name: /^(Previous|Next) drink$/ })
      .filter((btn) => !footer!.contains(btn))
      .forEach((btn) => {
        btn.style.display = "none";
      });

    const prevButton = within(footer!).getByRole("button", { name: "Previous drink" });
    const nextButton = within(footer!).getByRole("button", { name: "Next drink" });

    expect(prevButton).toBeInTheDocument();
    expect(nextButton).toBeInTheDocument();
    expect(within(footer!).getByText("2 / 5")).toBeInTheDocument();

    expect(footer!.className).toContain("md:hidden");
    expect(footer!.className).toContain("shrink-0");
    expect(footer!.className).toContain("pb-[calc(0.75rem+env(safe-area-inset-bottom))]");
    expect(footer!.className).toContain("pt-3");
    expect(footer!.className).not.toContain("py-2");

    // Shift+Tab from first (Close) wraps to last (Next)
    closeButton.focus();
    const shiftTabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(shiftTabEvent);
    expect(shiftTabEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(nextButton);

    // Tab from last (Next) wraps to first (Close)
    const tabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(tabEvent);
    expect(tabEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeButton);
  });
});
