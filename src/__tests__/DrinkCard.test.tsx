import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { DrinkCard, stripParentheticals } from "@/components/ui/DrinkCard";
import { drinks } from "@/data/drinks";
import type { Drink } from "@/data/types";

beforeEach(() => {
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

describe("stripParentheticals", () => {
  it("preserves text after inline parentheticals", () => {
    expect(stripParentheticals("Guandules (pigeon pea) Orgeat")).toBe(
      "Guandules Orgeat"
    );
  });

  it("removes trailing parenthetical notes", () => {
    expect(
      stripParentheticals("Licor 43 (backloaded after clarification)")
    ).toBe("Licor 43");
    expect(stripParentheticals("Chinola (passion fruit)")).toBe("Chinola");
    expect(
      stripParentheticals(
        "Mabí Bark Syrup (pushed drier — reduced sugar or converted to tincture + minimal demerara)"
      )
    ).toBe("Mabí Bark Syrup");
  });

  it("handles multiple parentheticals and collapses extra whitespace", () => {
    expect(stripParentheticals("Aged (12yr)  Rum  (Dominican)")).toBe(
      "Aged Rum"
    );
  });

  it("keeps labels without parentheses unchanged", () => {
    expect(stripParentheticals("Velvet Falernum")).toBe("Velvet Falernum");
    expect(stripParentheticals("White Rum")).toBe("White Rum");
  });

  it("keeps unclosed parentheses intact", () => {
    expect(stripParentheticals("House Syrup (draft note")).toBe(
      "House Syrup (draft note"
    );
  });
});

describe("DrinkCard modifier and base stripping", () => {
  it("renders Coco Concon with 'Guandules Orgeat' instead of truncating to 'Guandules'", () => {
    const cocoConcon = drinks.find((d) => d.slug === "coco-concon")!;
    render(<DrinkCard drink={cocoConcon} index={0} onClick={vi.fn()} />);

    expect(screen.getByText("Guandules Orgeat")).toBeInTheDocument();
    expect(screen.queryByText(/^Guandules$/)).not.toBeInTheDocument();
    expect(screen.getByText("Velvet Falernum")).toBeInTheDocument();
    expect(screen.getByText("Coconut Water")).toBeInTheDocument();
  });

  it("strips trailing parentheticals cleanly on Sueño Clarificado and Chinola Eléctrica", () => {
    const sueno = drinks.find((d) => d.slug === "sueno-clarificado")!;
    const { unmount } = render(
      <DrinkCard drink={sueno} index={0} onClick={vi.fn()} />
    );
    expect(screen.getByText("Licor 43")).toBeInTheDocument();
    expect(
      screen.queryByText(/backloaded after clarification/)
    ).not.toBeInTheDocument();
    unmount();

    const chinola = drinks.find((d) => d.slug === "chinola-electrica")!;
    render(<DrinkCard drink={chinola} index={1} onClick={vi.fn()} />);
    expect(screen.getByText("Chinola")).toBeInTheDocument();
    expect(screen.queryByText(/passion fruit/)).not.toBeInTheDocument();
  });

  it("renders clean base and first 3 modifier labels for all 15 drinks", () => {
    for (const [index, drink] of drinks.entries()) {
      const { unmount } = render(
        <DrinkCard drink={drink} index={index} onClick={vi.fn()} />
      );

      const expectedBase = stripParentheticals(drink.base);
      expect(expectedBase.length).toBeGreaterThan(0);
      expect(expectedBase).not.toContain("(");
      expect(expectedBase).not.toContain(")");
      expect(screen.getByText(expectedBase)).toBeInTheDocument();

      for (const mod of drink.modifiers.slice(0, 3)) {
        const expectedMod = stripParentheticals(mod);
        expect(expectedMod.length).toBeGreaterThan(0);
        expect(expectedMod).not.toContain("(");
        expect(expectedMod).not.toContain(")");
        expect(screen.getByText(expectedMod)).toBeInTheDocument();
      }

      unmount();
    }
  });

  it("preserves inline parenthetical trailing text on base and keeps unclosed parentheses intact", () => {
    const customDrink: Drink = {
      ...drinks[0],
      base: "Clairin (Haitian cane) Blend",
      modifiers: ["House Syrup (unfinished note", "Lime"],
    };

    render(<DrinkCard drink={customDrink} index={0} onClick={vi.fn()} />);

    expect(screen.getByText("Clairin Blend")).toBeInTheDocument();
    expect(screen.getByText("House Syrup (unfinished note")).toBeInTheDocument();
    expect(screen.getByText("Lime")).toBeInTheDocument();
  });
});
