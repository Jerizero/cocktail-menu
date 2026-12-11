import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { drinks } from "@/data/drinks";
import { DrinkRadar } from "@/components/charts/DrinkRadar";
import { DimensionalHeatmap } from "@/components/charts/DimensionalHeatmap";
import { FlavorScatter } from "@/components/charts/FlavorScatter";
import { DRMap } from "@/components/ui/DRMap";
import { SpiritBars } from "@/components/charts/SpiritBars";

class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin = "";
  readonly thresholds: ReadonlyArray<number> = [];
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  takeRecords = vi.fn(() => []);
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  Object.defineProperty(window, "matchMedia", {
    writable: true,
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
});

describe("DrinkRadar", () => {
  it("uses an expanded 340x340 viewBox with non-clipping axis labels and inward 10/10 offset", () => {
    const sueno = drinks.find((d) => d.id === 1)!;
    const { container } = render(
      <DrinkRadar dimensions={sueno.dimensions} color="#6E3A12" animate={false} />
    );

    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("viewBox", "0 0 340 340");

    const weightLabel = screen.getByText("Weight");
    const sweetLabel = screen.getByText("Sweet");
    expect(Number(weightLabel.getAttribute("x"))).toBeGreaterThanOrEqual(36);
    expect(Number(sweetLabel.getAttribute("x"))).toBeLessThanOrEqual(304);

    const complexityLabel = screen.getByText("Complexity");
    const complexityValue = screen.getByText("10");
    const dx =
      Number(complexityLabel.getAttribute("x")) -
      Number(complexityValue.getAttribute("x"));
    const dy =
      Number(complexityLabel.getAttribute("y")) -
      Number(complexityValue.getAttribute("y"));
    expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(40);
  });

  it("handles extreme profiles with multiple 10s and 0s without clipping", () => {
    render(
      <DrinkRadar
        dimensions={{
          boozy: 10,
          refreshing: 0,
          sweet: 10,
          dry: 0,
          bitter: 10,
          tart: 0,
          weight: 10,
          complexity: 10,
        }}
        color="#A94E0F"
        animate={false}
      />
    );

    for (const valueEl of screen.getAllByText("10")) {
      const x = Number(valueEl.getAttribute("x"));
      const y = Number(valueEl.getAttribute("y"));
      expect(x).toBeGreaterThan(40);
      expect(x).toBeLessThan(300);
      expect(y).toBeGreaterThan(40);
      expect(y).toBeLessThan(300);
    }
  });
});

describe("DimensionalHeatmap", () => {
  it("renders canonical accented row labels and widened column spacing", () => {
    const { container } = render(<DimensionalHeatmap />);

    const svg = container.querySelector("svg");
    expect(svg).toHaveClass("max-w-[780px]");
    expect(svg?.getAttribute("viewBox")).toMatch(/^0 0 740 /);

    expect(screen.getByText("Sueño")).toBeInTheDocument();
    expect(screen.getByText("Mabí")).toBeInTheDocument();
    expect(screen.getByText("Fuego y Humo")).toBeInTheDocument();
    expect(screen.getByText("Piña Fantasma")).toBeInTheDocument();

    const weightHeader = screen.getByText("Weight");
    const complexityHeader = screen.getByText("Complexity");
    expect(
      Number(complexityHeader.getAttribute("x")) -
        Number(weightHeader.getAttribute("x"))
    ).toBe(76);
  });
});

describe("FlavorScatter", () => {
  it("dynamically annotates the highest complexity drink at 10/10 inside the plot area", () => {
    render(<FlavorScatter />);

    const callout = screen.getByText("Highest complexity: 10/10");
    expect(callout).toBeInTheDocument();
    expect(screen.queryByText("Highest complexity: 9/10")).not.toBeInTheDocument();

    const calloutX = Number(callout.getAttribute("x"));
    const calloutY = Number(callout.getAttribute("y"));
    expect(calloutX).toBeGreaterThan(0);
    expect(calloutX).toBeLessThan(550);
    expect(calloutY).toBeGreaterThan(0);
    expect(calloutY).toBeLessThan(400);

    expect(screen.getByText("Sueño")).toBeInTheDocument();
    expect(screen.getByText("Mabí")).toBeInTheDocument();
    expect(screen.getByText("Fuego y Humo")).toBeInTheDocument();
    expect(screen.getByText("Piña Fantasma")).toBeInTheDocument();
  });
});

describe("DRMap", () => {
  it("places Santo Domingo below the southern coastline stroke (y > 175)", () => {
    render(<DRMap activeRegion={null} onSelectRegion={vi.fn()} />);

    const label = screen.getByText("Santo Domingo");
    expect(Number(label.getAttribute("y"))).toBeGreaterThan(175);
  });
});

describe("SpiritBars", () => {
  it("displays 13 Drinks and 16 spirit uses on separate lines without a middle dot", () => {
    render(<SpiritBars />);

    const drinksLabel = screen.getByText("13 Drinks");
    const usesLabel = screen.getByText("16 spirit uses");
    expect(drinksLabel).toBeInTheDocument();
    expect(usesLabel).toBeInTheDocument();
    expect(drinksLabel).not.toBe(usesLabel);
    expect(Number(usesLabel.getAttribute("y"))).toBeGreaterThan(
      Number(drinksLabel.getAttribute("y"))
    );
    expect(screen.queryByText(/16 Drinks/)).not.toBeInTheDocument();
    expect(screen.queryByText(/·/)).not.toBeInTheDocument();
  });
});
