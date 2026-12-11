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

// Mock hooks that depend on browser APIs not fully implemented in jsdom
vi.mock("@/hooks/useReducedMotion", () => ({
  useReducedMotion: () => true,
}));

vi.mock("@/hooks/useIsMobile", () => ({
  useIsMobile: () => false,
}));

vi.mock("@/hooks/useDrinkNavigation", () => ({
  useDrinkNavigation: () => ({
    openDrinkModal: vi.fn(),
    closeDrinkModal: vi.fn(),
    activeDrinkId: null,
  }),
}));

beforeEach(() => {
  // Mock IntersectionObserver for framer-motion useInView
  class MockIntersectionObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  window.scrollTo = vi.fn();
});

describe("DRMap focus indicators", () => {
  it("renders a 3px #1C1917 focus stroke on Samaná and Tenares paths even when already active", () => {
    const onSelectRegion = vi.fn();
    const { getByRole, rerender } = render(
      <DRMap activeRegion="samana" onSelectRegion={onSelectRegion} />
    );

    const samana = getByRole("button", { name: /Samaná region/i });
    const tenares = getByRole("button", { name: /Tenares region/i });

    expect(samana.getAttribute("class") ?? "").not.toContain("outline-none");
    expect(tenares.getAttribute("class") ?? "").not.toContain("outline-none");

    // Active Samaná before focus uses #A94E0F / 2px
    expect(samana).toHaveAttribute("stroke", "#A94E0F");
    expect(samana).toHaveAttribute("stroke-width", "2");

    // Focus active Samaná -> distinct 3px #1C1917 stroke
    fireEvent.focus(samana);
    expect(samana).toHaveAttribute("stroke", "#1C1917");
    expect(samana).toHaveAttribute("stroke-width", "3");

    // Blur Samaná -> returns to active stroke
    fireEvent.blur(samana);
    expect(samana).toHaveAttribute("stroke", "#A94E0F");
    expect(samana).toHaveAttribute("stroke-width", "2");

    // Rerender with Tenares active and focus it
    rerender(<DRMap activeRegion="tenares" onSelectRegion={onSelectRegion} />);
    expect(tenares).toHaveAttribute("stroke", "#6E3A12");
    expect(tenares).toHaveAttribute("stroke-width", "2");

    fireEvent.focus(tenares);
    expect(tenares).toHaveAttribute("stroke", "#1C1917");
    expect(tenares).toHaveAttribute("stroke-width", "3");

    fireEvent.blur(tenares);
    expect(tenares).toHaveAttribute("stroke", "#6E3A12");
    expect(tenares).toHaveAttribute("stroke-width", "2");
  });

  it("does not apply outline-none or low-contrast rings on RegionSelector buttons", () => {
    const { getAllByRole } = render(
      <RegionSelector activeRegion={null} onSelectRegion={vi.fn()} />
    );

    for (const btn of getAllByRole("button")) {
      expect(btn.className).not.toContain("outline-none");
      expect(btn.className).not.toContain("ring-amber");
    }
  });
});

describe("FlavorScatter keyboard focus parity", () => {
  it("renders a 2px #6E3A12 offset focus ring and highlights the label on dot focus", () => {
    const { container, getAllByRole } = render(
      <FlavorScatter onSelectDrink={vi.fn()} />
    );

    const dots = getAllByRole("button");
    expect(dots.length).toBe(drinks.length);

    const firstDot = dots[0];
    // Before focus, no #6E3A12 focus ring circle with fill="none"
    expect(
      firstDot.querySelector('circle[fill="none"][stroke="#6E3A12"]')
    ).toBeNull();

    fireEvent.focus(firstDot);
    const focusRing = firstDot.querySelector(
      'circle[fill="none"][stroke="#6E3A12"]'
    );
    expect(focusRing).not.toBeNull();
    expect(focusRing).toHaveAttribute("stroke-width", "2");

    // Matching label should be highlighted with #6E3A12 and opacity 1
    const labels = container.querySelectorAll("text.pointer-events-none");
    expect(labels[0]).toHaveAttribute("fill", "#6E3A12");
    expect(labels[0]).toHaveAttribute("opacity", "1");

    fireEvent.blur(firstDot);
    expect(
      firstDot.querySelector('circle[fill="none"][stroke="#6E3A12"]')
    ).toBeNull();
    expect(labels[0]).toHaveAttribute("fill", "#8C4310");
  });
});

describe("DimensionalHeatmap keyboard focus parity", () => {
  it("renders a row highlight and 2px #6E3A12 perimeter stroke on row focus", () => {
    const { getAllByRole } = render(
      <DimensionalHeatmap onSelectDrink={vi.fn()} />
    );

    const rows = getAllByRole("button");
    expect(rows.length).toBe(drinks.length);

    const firstRow = rows[0];
    expect(
      firstRow.querySelector('rect[fill="none"][stroke="#6E3A12"]')
    ).toBeNull();

    fireEvent.focus(firstRow);
    const perimeter = firstRow.querySelector(
      'rect[fill="none"][stroke="#6E3A12"]'
    );
    expect(perimeter).not.toBeNull();
    expect(perimeter).toHaveAttribute("stroke-width", "2");

    // Row highlight rect and label color should update on focus
    const rowLabel = firstRow.querySelector("text");
    expect(firstRow.querySelector('rect[fill="#FBBF24"][x="8"]')).not.toBeNull();
    expect(rowLabel).toHaveAttribute("fill", "#8C4310");

    fireEvent.blur(firstRow);
    expect(
      firstRow.querySelector('rect[fill="none"][stroke="#6E3A12"]')
    ).toBeNull();
    expect(firstRow.querySelector('rect[fill="#FBBF24"][x="8"]')).toBeNull();
    expect(rowLabel).toHaveAttribute("fill", "#6E3A12");
  });
});

describe("SpiritBars keyboard focus parity", () => {
  it("renders a 2px #1C1917 focus outline when focusing either a donut arc or legend button", () => {
    const { container } = render(<SpiritBars onHighlight={vi.fn()} />);

    const svgArcs = container.querySelectorAll('svg g[role="button"]');
    const legendButtons = container.querySelectorAll("button[type='button']");
    expect(svgArcs.length).toBeGreaterThan(0);
    expect(legendButtons.length).toBe(svgArcs.length);

    // Focus first SVG arc
    fireEvent.focus(svgArcs[0]);
    const arcFocusPath = svgArcs[0].querySelector(
      'path[fill="none"][stroke="#1C1917"]'
    );
    expect(arcFocusPath).not.toBeNull();
    expect(arcFocusPath).toHaveAttribute("stroke-width", "2");

    fireEvent.blur(svgArcs[0]);
    expect(
      svgArcs[0].querySelector('path[fill="none"][stroke="#1C1917"]')
    ).toBeNull();

    // Focus first legend button -> highlights corresponding arc with 2px #1C1917 stroke
    fireEvent.focus(legendButtons[0]);
    expect(
      svgArcs[0].querySelector('path[fill="none"][stroke="#1C1917"]')
    ).not.toBeNull();

    fireEvent.blur(legendButtons[0]);
    expect(
      svgArcs[0].querySelector('path[fill="none"][stroke="#1C1917"]')
    ).toBeNull();
  });
});

describe("UI components remove outline-none and low-contrast focus rings", () => {
  it("DrinkCard button uses global :focus-visible without outline-none or ring-amber", () => {
    const { getByRole } = render(
      <DrinkCard drink={drinks[0]} index={0} onClick={vi.fn()} />
    );
    const btn = getByRole("button");
    expect(btn.className).not.toContain("outline-none");
    expect(btn.className).not.toContain("ring-amber");
  });

  it("DrinkModal close button uses global :focus-visible without outline-none or ring-amber", () => {
    const { getByRole } = render(
      <DrinkModal drink={drinks[0]} onClose={vi.fn()} />
    );
    const closeBtn = getByRole("button", { name: "Close" });
    expect(closeBtn.className).not.toContain("outline-none");
    expect(closeBtn.className).not.toContain("ring-amber");
  });

  it("TechniqueSection toggle and drink pill buttons have no outline-none or ring-amber", () => {
    const { getAllByRole } = render(<TechniqueSection />);
    const toggleButtons = getAllByRole("button");
    expect(toggleButtons.length).toBeGreaterThan(0);

    // Expand first technique card to reveal drink pill buttons
    fireEvent.click(toggleButtons[0]);

    for (const btn of getAllByRole("button")) {
      expect(btn.className).not.toContain("outline-none");
      expect(btn.className).not.toContain("ring-amber");
    }
  });

  it("SpiritSection drink buttons have no outline-none or ring-amber", () => {
    const { container, getAllByRole } = render(<SpiritSection />);
    const legendButtons = container.querySelectorAll("button[type='button']");
    // Select first spirit to render connected drink buttons
    fireEvent.click(legendButtons[0]);

    for (const btn of getAllByRole("button")) {
      expect(btn.className).not.toContain("outline-none");
      expect(btn.className).not.toContain("ring-amber");
    }
  });
});
