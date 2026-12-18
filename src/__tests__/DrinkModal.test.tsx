import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { drinks } from "@/data/drinks";
import type { Drink } from "@/data/types";

beforeEach(() => {
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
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
  it("renders accessible Previous, Next, and Close buttons with lucide-react icons", () => {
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
    expect(dialog.className).toContain("pb-[env(safe-area-inset-bottom)]");
    expect(dialog.className).not.toContain("md:pb-[env(safe-area-inset-bottom)]");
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
    const closeButton = within(dialog).getByRole("button", { name: "Close" });

    // Mobile sticky nav buttons must not be rendered inside the dialog on desktop
    expect(within(dialog).queryByRole("button", { name: "Previous drink" })).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Next drink" })).not.toBeInTheDocument();

    expect(document.activeElement).toBe(closeButton);

    const tabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(tabEvent);
    expect(tabEvent.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(closeButton);

    const shiftTabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.dispatchEvent(shiftTabEvent);
    expect(shiftTabEvent.defaultPrevented).toBe(true);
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
