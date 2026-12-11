import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { drinks } from "@/data/drinks";
import { DrinkRadar } from "@/components/charts/DrinkRadar";
import { DimensionalHeatmap } from "@/components/charts/DimensionalHeatmap";
import { FlavorScatter } from "@/components/charts/FlavorScatter";
import { DRMap } from "@/components/ui/DRMap";
import { SpiritBars } from "@/components/charts/SpiritBars";

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
      takeRecords = vi.fn(() => []);
    }
  );
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn((query: string) => ({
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

    expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 340 340");
    expect(Number(screen.getByText("Weight").getAttribute("x"))).toBeGreaterThanOrEqual(36);
    expect(Number(screen.getByText("Sweet").getAttribute("x"))).toBeLessThanOrEqual(304);

    const label = screen.getByText("Complexity");
    const val = screen.getByText("10");
    const dist = Math.hypot(
      Number(label.getAttribute("x")) - Number(val.getAttribute("x")),
      Number(label.getAttribute("y")) - Number(val.getAttribute("y"))
    );
    expect(dist).toBeGreaterThanOrEqual(40);
  });

  it("handles extreme profiles with multiple 10s and 0s without clipping", () => {
    render(
      <DrinkRadar
        dimensions={{ boozy: 10, refreshing: 0, sweet: 10, dry: 0, bitter: 10, tart: 0, weight: 10, complexity: 10 }}
        color="#A94E0F"
        animate={false}
      />
    );
    for (const el of screen.getAllByText("10")) {
      const x = Number(el.getAttribute("x"));
      const y = Number(el.getAttribute("y"));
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

    for (const label of ["Sueño", "Mabí", "Fuego y Humo", "Piña Fantasma"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(
      Number(screen.getByText("Complexity").getAttribute("x")) -
        Number(screen.getByText("Weight").getAttribute("x"))
    ).toBe(76);
  });
});

describe("FlavorScatter", () => {
  it("dynamically annotates the highest complexity drink at 10/10 inside the plot area", () => {
    render(<FlavorScatter />);
    const callout = screen.getByText("Highest complexity: 10/10");
    expect(callout).toBeInTheDocument();
    expect(screen.queryByText("Highest complexity: 9/10")).not.toBeInTheDocument();

    const x = Number(callout.getAttribute("x"));
    const y = Number(callout.getAttribute("y"));
    expect(x).toBeGreaterThan(0);
    expect(x).toBeLessThan(550);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(400);

    for (const label of ["Sueño", "Mabí", "Fuego y Humo", "Piña Fantasma"]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
});

describe("DRMap", () => {
  it("places Santo Domingo below the southern coastline stroke (y > 175)", () => {
    render(<DRMap activeRegion={null} onSelectRegion={vi.fn()} />);
    expect(Number(screen.getByText("Santo Domingo").getAttribute("y"))).toBeGreaterThan(175);
  });
});

describe("SpiritBars", () => {
  it("displays 13 Drinks and 16 spirit uses on separate lines without a middle dot", () => {
    render(<SpiritBars />);
    const drinksLabel = screen.getByText("13 Drinks");
    const usesLabel = screen.getByText("16 spirit uses");
    expect(drinksLabel).toBeInTheDocument();
    expect(usesLabel).toBeInTheDocument();
    expect(Number(usesLabel.getAttribute("y"))).toBeGreaterThan(Number(drinksLabel.getAttribute("y")));
    expect(screen.queryByText(/16 Drinks/)).not.toBeInTheDocument();
    expect(screen.queryByText(/·/)).not.toBeInTheDocument();
  });
});
