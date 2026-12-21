import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within, fireEvent, waitFor } from "@testing-library/react";
import { useState } from "react";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { MenuSection } from "@/components/sections/MenuSection";
import { DrinkNavigationProvider } from "@/hooks/useDrinkNavigation";
import { drinks } from "@/data/drinks";
import type { Drink } from "@/data/types";

// Mock matchMedia and IntersectionObserver for jsdom
beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;

  class MockIntersectionObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

afterEach(() => {
  window.history.replaceState(null, "", "/");
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
  vi.unstubAllGlobals();
});

const aperitivos = drinks.filter((d) => d.category === "aperitivos");
const firstDrink = aperitivos[0];
const middleDrink = aperitivos[1];
const lastDrink = aperitivos[aperitivos.length - 1];

describe("DrinkModal", () => {
  it("dismisses when clicking the dimmed backdrop and not when clicking inside the card", () => {
    const onClose = vi.fn();
    render(<DrinkModal drink={middleDrink} onClose={onClose} />);

    // Clicking inside the card content should NOT dismiss
    fireEvent.click(screen.getByText(middleDrink.name));
    expect(onClose).not.toHaveBeenCalled();

    // Clicking the backdrop should dismiss
    fireEvent.click(screen.getByTestId("drink-modal-backdrop"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("renders Close, Previous drink, and Next drink inside a single persistent role=dialog container", () => {
    render(
      <DrinkModal
        drink={middleDrink}
        onClose={vi.fn()}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        hasPrev={true}
        hasNext={true}
      />
    );

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-label", middleDrink.name);

    const prevBtn = screen.getByRole("button", { name: "Previous drink" });
    const nextBtn = screen.getByRole("button", { name: "Next drink" });
    const closeBtn = screen.getByRole("button", { name: "Close" });

    expect(dialog.contains(prevBtn)).toBe(true);
    expect(dialog.contains(nextBtn)).toBe(true);
    expect(dialog.contains(closeBtn)).toBe(true);
  });

  it("wraps Tab and Shift+Tab across Previous, Next, and Close on desktop viewports", () => {
    render(
      <DrinkModal
        drink={middleDrink}
        onClose={vi.fn()}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        hasPrev={true}
        hasNext={true}
      />
    );

    const prevBtn = screen.getByRole("button", { name: "Previous drink" });
    const nextBtn = screen.getByRole("button", { name: "Next drink" });
    const closeBtn = screen.getByRole("button", { name: "Close" });

    // Initial focus starts on Close
    expect(document.activeElement).toBe(closeBtn);

    // Tab wraps from Close -> Previous -> Next -> Close
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(prevBtn);

    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(nextBtn);

    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(closeBtn);

    // Shift+Tab cycles backwards: Close -> Next -> Previous -> Close
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(nextBtn);

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(prevBtn);

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(closeBtn);
  });

  it("skips hidden navigation arrows on mobile viewports and keeps Tab trapped on visible controls", () => {
    render(
      <DrinkModal
        drink={middleDrink}
        onClose={vi.fn()}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        hasPrev={true}
        hasNext={true}
      />
    );

    const prevBtn = screen.getByRole("button", { name: "Previous drink" });
    const nextBtn = screen.getByRole("button", { name: "Next drink" });
    const closeBtn = screen.getByRole("button", { name: "Close" });

    // Simulate mobile breakpoint where `hidden md:block` computes to display: none
    prevBtn.style.display = "none";
    nextBtn.style.display = "none";

    expect(document.activeElement).toBe(closeBtn);

    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(closeBtn);

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(closeBtn);
  });

  it("retains focus inside dialog on ArrowRight/ArrowLeft and recovers when focused nav button unmounts", () => {
    const Harness = () => {
      const [index, setIndex] = useState(1);
      const list = [firstDrink, middleDrink, lastDrink];
      return (
        <DrinkModal
          drink={list[index]}
          onClose={vi.fn()}
          hasPrev={index > 0}
          hasNext={index < list.length - 1}
          onPrev={() => setIndex((i) => Math.max(0, i - 1))}
          onNext={() => setIndex((i) => Math.min(list.length - 1, i + 1))}
        />
      );
    };

    render(<Harness />);
    const dialog = screen.getByRole("dialog");

    // Focus Next drink button, then activate it to move to lastDrink where Next unmounts
    const nextBtn = screen.getByRole("button", { name: "Next drink" });
    nextBtn.focus();
    expect(document.activeElement).toBe(nextBtn);

    fireEvent.click(nextBtn);

    expect(screen.queryByRole("button", { name: "Next drink" })).toBeNull();
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(document.body);

    // Announce newly displayed drink in polite live region
    const liveRegion = screen.getByRole("status");
    expect(liveRegion).toHaveAttribute("aria-live", "polite");
    expect(liveRegion).toHaveTextContent(lastDrink.name);

    // Navigate with ArrowLeft back to middleDrink, then focus Previous and press ArrowLeft to firstDrink
    fireEvent.keyDown(document, { key: "ArrowLeft" });
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(liveRegion).toHaveTextContent(middleDrink.name);

    const prevBtn = screen.getByRole("button", { name: "Previous drink" });
    prevBtn.focus();
    fireEvent.keyDown(document, { key: "ArrowLeft" });

    expect(screen.queryByRole("button", { name: "Previous drink" })).toBeNull();
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(document.body);
    expect(liveRegion).toHaveTextContent(firstDrink.name);
  });

  it("skips Tab focus trap without preventDefault when focus is outside the dialog container", () => {
    render(
      <div>
        <button type="button">Outside trigger</button>
        <DrinkModal
          drink={middleDrink}
          onClose={vi.fn()}
          onPrev={vi.fn()}
          onNext={vi.fn()}
          hasPrev={true}
          hasNext={true}
        />
      </div>
    );

    const outsideBtn = screen.getByRole("button", { name: "Outside trigger" });
    outsideBtn.focus();
    expect(document.activeElement).toBe(outsideBtn);

    const tabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(tabEvent);
    expect(tabEvent.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(outsideBtn);

    const shiftTabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(shiftTabEvent);
    expect(shiftTabEvent.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(outsideBtn);
  });

  it("ignores ArrowLeft and ArrowRight when focus is outside the dialog container", () => {
    const onPrev = vi.fn();
    const onNext = vi.fn();
    render(
      <div>
        <button type="button">Outside trigger</button>
        <DrinkModal
          drink={middleDrink}
          onClose={vi.fn()}
          onPrev={onPrev}
          onNext={onNext}
          hasPrev={true}
          hasNext={true}
        />
      </div>
    );

    const outsideBtn = screen.getByRole("button", { name: "Outside trigger" });
    outsideBtn.focus();
    expect(document.activeElement).toBe(outsideBtn);

    fireEvent.keyDown(document, { key: "ArrowLeft" });
    fireEvent.keyDown(document, { key: "ArrowRight" });

    expect(onPrev).not.toHaveBeenCalled();
    expect(onNext).not.toHaveBeenCalled();
  });
});

describe("MenuSection modal focus restoration", () => {
  it("restores focus to originating DrinkCard with preventScroll on Close, Escape, and backdrop click", async () => {
    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    const cardBtn = document.querySelector<HTMLButtonElement>(
      `#menu [data-drink-id="${firstDrink.id}"]`
    );
    expect(cardBtn).not.toBeNull();
    const focusSpy = vi.spyOn(cardBtn!, "focus");

    // 1. Open and close via Close button
    cardBtn!.focus();
    fireEvent.click(cardBtn!);
    expect(window.location.hash).toBe(`#drink-${firstDrink.slug}`);

    const closeBtn = screen.getByRole("button", { name: "Close" });
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(window.location.hash).toBe("");
    });
    expect(document.activeElement).toBe(cardBtn);
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });

    // 2. Open and close via Escape
    focusSpy.mockClear();
    fireEvent.click(cardBtn!);
    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => {
      expect(window.location.hash).toBe("");
    });
    expect(document.activeElement).toBe(cardBtn);
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });

    // 3. Open and close via backdrop click
    focusSpy.mockClear();
    fireEvent.click(cardBtn!);
    const backdrop = screen.getByTestId("drink-modal-backdrop");
    fireEvent.click(backdrop);

    await waitFor(() => {
      expect(window.location.hash).toBe("");
    });
    expect(document.activeElement).toBe(cardBtn);
    expect(focusSpy).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("falls back to matching DrinkCard when opened from URL hash with no trigger button", async () => {
    window.history.replaceState(null, "", `#drink-${firstDrink.slug}`);

    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole("dialog")).toBeInTheDocument();
    });

    fireEvent.keyDown(document, { key: "Escape" });

    const cardBtn = document.querySelector<HTMLButtonElement>(
      `#menu [data-drink-id="${firstDrink.id}"]`
    );
    expect(cardBtn).not.toBeNull();
    expect(document.activeElement).toBe(cardBtn);
    expect(window.location.hash).toBe("");
  });

  it("keeps focus on the originating DrinkCard if Escape or Close is triggered again during exit", () => {
    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    const cardBtn = document.querySelector<HTMLButtonElement>(
      `#menu [data-drink-id="${firstDrink.id}"]`
    );
    expect(cardBtn).not.toBeNull();

    cardBtn!.focus();
    fireEvent.click(cardBtn!);

    const closeBtn = screen.getByRole("button", { name: "Close" });
    fireEvent.click(closeBtn);
    expect(document.activeElement).toBe(cardBtn);

    // Repeated Escape and Close clicks while the modal is still mounted for exit animation
    fireEvent.keyDown(document, { key: "Escape" });
    expect(document.activeElement).toBe(cardBtn);

    const exitingCloseBtn = screen.queryByRole("button", { name: "Close" });
    if (exitingCloseBtn) {
      fireEvent.click(exitingCloseBtn);
    }
    expect(document.activeElement).toBe(cardBtn);

    // Pressing Tab while focus is back on the card during exit must not be intercepted
    const tabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(tabEvent);
    expect(tabEvent.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(cardBtn);
  });

  it("marks the exiting dialog shell inert and does not reopen on ArrowLeft, ArrowRight, or swipe during exit", async () => {
    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    const cardBtn = document.querySelector<HTMLButtonElement>(
      `#menu [data-drink-id="${middleDrink.id}"]`
    );
    expect(cardBtn).not.toBeNull();

    cardBtn!.focus();
    fireEvent.click(cardBtn!);

    const openDialog = screen.getByRole("dialog");
    expect(openDialog).not.toHaveAttribute("inert");
    expect(window.location.hash).toBe(`#drink-${middleDrink.slug}`);

    const closeBtn = screen.getByRole("button", { name: "Close" });
    fireEvent.click(closeBtn);

    expect(document.activeElement).toBe(cardBtn);
    await waitFor(() => {
      expect(window.location.hash).toBe("");
    });

    // Exiting dialog shell must immediately become inert so Tab skips its fading controls
    const exitingDialog = document.querySelector<HTMLElement>('[role="dialog"]');
    expect(exitingDialog).not.toBeNull();
    expect(exitingDialog).toHaveAttribute("inert");

    // ArrowLeft and ArrowRight while exiting must not reopen the modal or restore the hash
    fireEvent.keyDown(document, { key: "ArrowLeft" });
    fireEvent.keyDown(document, { key: "ArrowRight" });
    expect(window.location.hash).toBe("");
    expect(document.activeElement).toBe(cardBtn);
    expect(document.querySelector('[role="dialog"]:not([inert])')).toBeNull();

    // Swiping on the fading card must also not reopen the modal or restore the hash
    const exitingCard = screen.queryByTestId("drink-modal-card");
    if (exitingCard) {
      fireEvent.touchStart(exitingCard, { touches: [{ clientX: 200, clientY: 100 }] });
      fireEvent.touchEnd(exitingCard, { changedTouches: [{ clientX: 50, clientY: 100 }] });
      fireEvent.touchStart(exitingCard, { touches: [{ clientX: 50, clientY: 100 }] });
      fireEvent.touchEnd(exitingCard, { changedTouches: [{ clientX: 200, clientY: 100 }] });
    }
    expect(window.location.hash).toBe("");
    expect(document.activeElement).toBe(cardBtn);
    expect(document.querySelector('[role="dialog"]:not([inert])')).toBeNull();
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
  }, 15000);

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
    const card = within(dialog).getByTestId("drink-modal-card");
    expect(card.className).toContain("pb-[env(safe-area-inset-bottom)]");
    expect(card.className).not.toContain("md:pb-[env(safe-area-inset-bottom)]");
    expect(within(dialog).queryByRole("button", { name: "Previous drink" })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Next drink" })).not.toBeInTheDocument();
  });

  it("does not render mobile sticky nav buttons on desktop and keeps Tab trapped inside the dialog", () => {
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
    const card = within(dialog).getByTestId("drink-modal-card");
    const closeButton = within(dialog).getByRole("button", { name: "Close" });
    const prevButton = within(dialog).getByRole("button", { name: "Previous drink" });
    const nextButton = within(dialog).getByRole("button", { name: "Next drink" });

    // Mobile sticky nav bar must not be rendered on desktop
    expect(within(dialog).queryByTestId("drink-modal-mobile-nav")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("2 / 5")).not.toBeInTheDocument();
    expect(within(card).queryByRole("button", { name: "Previous drink" })).not.toBeInTheDocument();
    expect(within(card).queryByRole("button", { name: "Next drink" })).not.toBeInTheDocument();

    expect(document.activeElement).toBe(closeButton);

    const tabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(tabEvent);
    expect(tabEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(prevButton);

    const shiftTabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(shiftTabEvent);
    expect(shiftTabEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeButton);
    expect(dialog.contains(nextButton)).toBe(true);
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
    const prevButton = within(dialog).getByRole("button", { name: "Previous drink" });
    const nextButton = within(dialog).getByRole("button", { name: "Next drink" });

    expect(prevButton).toBeInTheDocument();
    expect(nextButton).toBeInTheDocument();
    expect(within(dialog).getByText("2 / 5")).toBeInTheDocument();

    const stickyBar = prevButton.parentElement;
    expect(stickyBar).not.toBeNull();
    expect(stickyBar!.className).toContain("sticky");
    expect(stickyBar!.className).toContain("bottom-0");
    expect(stickyBar!.className).toContain("pb-[calc(0.5rem+env(safe-area-inset-bottom))]");
    expect(stickyBar!.className).toContain("pt-2");
    expect(stickyBar!.className).not.toContain("py-2");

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
