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

    const prevButton = screen.getByRole("button", { name: "Previous drink" });
    const nextButton = screen.getByRole("button", { name: "Next drink" });
    const closeButton = screen.getByRole("button", { name: "Close" });

    for (const button of [prevButton, nextButton, closeButton]) {
      const svg = button.querySelector("svg");
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("stroke-width", "1.75");
      expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    }

    fireEvent.click(prevButton);
    expect(onPrev).toHaveBeenCalledTimes(1);

    fireEvent.click(nextButton);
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
