import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { DRMap, RegionSelector } from "@/components/ui/DRMap";
import { FlavorScatter } from "@/components/charts/FlavorScatter";
import { DimensionalHeatmap } from "@/components/charts/DimensionalHeatmap";
import { SpiritBars } from "@/components/charts/SpiritBars";
import { DrinkCard } from "@/components/ui/DrinkCard";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { TechniqueSection } from "@/components/sections/TechniqueSection";
import { SpiritSection } from "@/components/sections/SpiritSection";
import { drinks } from "@/data/drinks";

vi.mock("@/hooks/useReducedMotion", () => ({ useReducedMotion: () => true }));
let mockIsMobile = false;
vi.mock("@/hooks/useIsMobile", () => ({ useIsMobile: () => mockIsMobile }));
vi.mock("@/hooks/useDrinkNavigation", () => ({
  useDrinkNavigation: () => ({ openDrinkModal: vi.fn(), closeDrinkModal: vi.fn(), activeDrinkId: null }),
}));

beforeEach(() => {
  mockIsMobile = false;
  class MockIntersectionObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  window.scrollTo = vi.fn();
});

const expectCleanFocusClasses = (elements: HTMLElement[]) => {
  for (const el of elements) {
    expect(el.className).not.toContain("outline-none");
    expect(el.className).not.toContain("ring-amber");
  }
};

describe("DRMap focus indicators", () => {
  it("renders a 3px #1C1917 focus stroke on Samaná and Tenares paths even when already active", () => {
    const onSelectRegion = vi.fn();
    const { getByRole, rerender } = render(<DRMap activeRegion="samana" onSelectRegion={onSelectRegion} />);
    const samana = getByRole("button", { name: /Samaná region/i });
    const tenares = getByRole("button", { name: /Tenares region/i });

    expect(samana.getAttribute("class") ?? "").not.toContain("outline-none");
    expect(tenares.getAttribute("class") ?? "").not.toContain("outline-none");

    for (const [region, el, activeStroke] of [
      ["samana", samana, "#A94E0F"],
      ["tenares", tenares, "#6E3A12"],
    ] as const) {
      rerender(<DRMap activeRegion={region} onSelectRegion={onSelectRegion} />);
      expect(el).toHaveAttribute("stroke", activeStroke);
      expect(el).toHaveAttribute("stroke-width", "2");

      fireEvent.focus(el);
      expect(el).toHaveAttribute("stroke", "#1C1917");
      expect(el).toHaveAttribute("stroke-width", "3");

      fireEvent.blur(el);
      expect(el).toHaveAttribute("stroke", activeStroke);
      expect(el).toHaveAttribute("stroke-width", "2");
    }
  });

  it("does not apply outline-none or low-contrast rings on RegionSelector buttons", () => {
    const { getAllByRole } = render(<RegionSelector activeRegion={null} onSelectRegion={vi.fn()} />);
    expectCleanFocusClasses(getAllByRole("button"));
  });
});

describe("FlavorScatter keyboard focus parity", () => {
  it("renders a 2px #6E3A12 offset focus ring and highlights the label on dot focus", () => {
    const { container, getAllByRole } = render(<FlavorScatter onSelectDrink={vi.fn()} />);
    const dots = getAllByRole("button");
    expect(dots.length).toBe(drinks.length);

    const ringSelector = 'circle[fill="none"][stroke="#6E3A12"]';
    const firstDot = dots[0];
    expect(firstDot.querySelector(ringSelector)).toBeNull();

    fireEvent.focus(firstDot);
    const focusRing = firstDot.querySelector(ringSelector);
    expect(focusRing).not.toBeNull();
    expect(focusRing).toHaveAttribute("stroke-width", "2");

    const labels = container.querySelectorAll("text.pointer-events-none");
    expect(labels[0]).toHaveAttribute("fill", "#6E3A12");
    expect(labels[0]).toHaveAttribute("opacity", "1");

    fireEvent.blur(firstDot);
    expect(firstDot.querySelector(ringSelector)).toBeNull();
    expect(labels[0]).toHaveAttribute("fill", "#8C4310");
  });

  it("renders a 2px #6E3A12 offset focus ring on mobile dot focus and clears on blur", () => {
    mockIsMobile = true;
    const { container } = render(<FlavorScatter onSelectDrink={vi.fn()} />);
    const dots = container.querySelectorAll('svg g[role="button"]');
    expect(dots.length).toBe(drinks.length);

    const ringSelector = 'circle[fill="none"][stroke="#6E3A12"]';
    expect(dots[0].querySelector(ringSelector)).toBeNull();

    fireEvent.focus(dots[0]);
    const focusRing = dots[0].querySelector(ringSelector);
    expect(focusRing).not.toBeNull();
    expect(focusRing).toHaveAttribute("stroke-width", "2");

    fireEvent.blur(dots[0]);
    expect(dots[0].querySelector(ringSelector)).toBeNull();
  });
});

describe("DimensionalHeatmap keyboard focus parity", () => {
  it("renders a row highlight and 2px #6E3A12 perimeter outline on row focus", () => {
    const { getAllByRole } = render(<DimensionalHeatmap onSelectDrink={vi.fn()} />);
    const rowButtons = getAllByRole("button");
    expect(rowButtons.length).toBe(drinks.length);
    expectCleanFocusClasses(rowButtons);

    const firstButton = rowButtons[0];
    const firstRow = firstButton.closest("tr");
    expect(firstRow).not.toBeNull();
    expect(firstRow?.style.outline).toBe("");
    expect(firstRow?.style.backgroundColor).toBe("transparent");
    expect(firstButton.style.color).toBe("rgb(110, 58, 18)");

    fireEvent.focus(firstButton);
    expect(firstRow?.style.outline).toMatch(/^2px solid (#6E3A12|rgb\(110, 58, 18\))$/i);
    expect(firstRow?.style.backgroundColor).toBe("rgba(251, 191, 36, 0.12)");
    expect(firstButton.style.color).toBe("rgb(140, 67, 16)");

    fireEvent.blur(firstButton);
    expect(firstRow?.style.outline).toBe("");
    expect(firstRow?.style.backgroundColor).toBe("transparent");
    expect(firstButton.style.color).toBe("rgb(110, 58, 18)");
  });
});

describe("SpiritBars keyboard focus parity", () => {
  it("renders a 2px #1C1917 focus outline when focusing either a donut arc or legend button", () => {
    const { container } = render(<SpiritBars onHighlight={vi.fn()} />);
    const svgArcs = container.querySelectorAll('svg g[role="button"]');
    const legendButtons = container.querySelectorAll("button[type='button']");
    expect(svgArcs.length).toBeGreaterThan(0);
    expect(legendButtons.length).toBe(svgArcs.length);

    const arcStroke = 'path[fill="none"][stroke="#1C1917"]';
    fireEvent.focus(svgArcs[0]);
    const arcFocusPath = svgArcs[0].querySelector(arcStroke);
    expect(arcFocusPath).not.toBeNull();
    expect(arcFocusPath).toHaveAttribute("stroke-width", "2");

    fireEvent.blur(svgArcs[0]);
    expect(svgArcs[0].querySelector(arcStroke)).toBeNull();

    fireEvent.focus(legendButtons[0]);
    expect(svgArcs[0].querySelector(arcStroke)).not.toBeNull();

    fireEvent.blur(legendButtons[0]);
    expect(svgArcs[0].querySelector(arcStroke)).toBeNull();
  });
});

describe("UI components remove outline-none and low-contrast focus rings", () => {
  it("DrinkCard button uses global :focus-visible without outline-none, ring-amber, or clipping overflow-hidden", () => {
    const { container, getByRole } = render(<DrinkCard drink={drinks[0]} index={0} onClick={vi.fn()} />);
    expectCleanFocusClasses([getByRole("button")]);
    expect(container.querySelector("article")?.className).not.toContain("overflow-hidden");
  });

  it("DrinkModal close button uses global :focus-visible without outline-none or ring-amber", () => {
    const { getByRole } = render(<DrinkModal drink={drinks[0]} onClose={vi.fn()} />);
    expectCleanFocusClasses([getByRole("button", { name: "Close" })]);
  });

  it("TechniqueSection toggle and drink pill buttons have no outline-none or ring-amber", () => {
    const { getAllByRole } = render(<TechniqueSection />);
    const toggleButtons = getAllByRole("button");
    expect(toggleButtons.length).toBeGreaterThan(0);
    fireEvent.click(toggleButtons[0]);
    expectCleanFocusClasses(getAllByRole("button"));
  });

  it("SpiritSection drink buttons have no outline-none or ring-amber", () => {
    const { container, getAllByRole } = render(<SpiritSection />);
    fireEvent.click(container.querySelectorAll("button[type='button']")[0]);
    expectCleanFocusClasses(getAllByRole("button"));
  });
});
