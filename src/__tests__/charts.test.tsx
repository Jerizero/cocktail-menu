import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { drinks } from "@/data/drinks";
import { getShortName } from "@/lib/chart-data";
import { DrinkRadar } from "@/components/charts/DrinkRadar";
import {
  FlavorScatter,
  computeLabelPlacements,
  getPosition,
  estimateLabelRect,
} from "@/components/charts/FlavorScatter";
import { DimensionalHeatmap } from "@/components/charts/DimensionalHeatmap";
import { DimensionalSection } from "@/components/sections/DimensionalSection";

const mockOpenDrinkModal = vi.fn();
let mockIsMobile = false;

vi.mock("@/hooks/useDrinkNavigation", () => ({
  useDrinkNavigation: () => ({
    pendingDrinkId: null,
    openDrinkModal: mockOpenDrinkModal,
    clearPendingDrink: vi.fn(),
  }),
}));

vi.mock("@/hooks/useIsMobile", () => ({
  useIsMobile: () => mockIsMobile,
}));

vi.mock("@/hooks/useReducedMotion", () => ({
  useReducedMotion: () => true,
}));

const rectsOverlap = (
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

beforeEach(() => {
  mockIsMobile = false;
  mockOpenDrinkModal.mockClear();

  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver;
});

describe("FlavorScatter computeLabelPlacements", () => {
  it("places all 15 drink labels with zero label-dot and zero label-label overlap", () => {
    const placements = computeLabelPlacements();
    expect(placements).toHaveLength(drinks.length);

    const labelRects = placements.map((p) => {
      const drink = drinks.find((d) => d.id === p.drinkId)!;
      return {
        drinkId: p.drinkId,
        name: getShortName(drink),
        rect: estimateLabelRect(p.x, p.y, p.anchor, getShortName(drink)),
      };
    });

    const dotRects = drinks.map((d) => {
      const pos = getPosition(d);
      return {
        drinkId: d.id,
        rect: {
          x: pos.x - pos.r,
          y: pos.y - pos.r,
          w: pos.r * 2,
          h: pos.r * 2,
        },
      };
    });

    for (const label of labelRects) {
      for (const dot of dotRects) {
        expect(
          rectsOverlap(label.rect, dot.rect),
          `Label "${label.name}" overlaps dot ${dot.drinkId}`
        ).toBe(false);
      }
    }

    for (let i = 0; i < labelRects.length; i++) {
      for (let j = i + 1; j < labelRects.length; j++) {
        expect(
          rectsOverlap(labelRects[i].rect, labelRects[j].rect),
          `Label "${labelRects[i].name}" overlaps label "${labelRects[j].name}"`
        ).toBe(false);
      }
    }
  });
});

describe("DrinkRadar", () => {
  it("renders expanded 340x340 viewBox, all 8 labels, and inward score 10 for Sueño Clarificado", () => {
    const sueno = drinks.find((d) => d.id === 1)!;
    const { container } = render(
      <DrinkRadar dimensions={sueno.dimensions} color="#C45C26" animate={false} />
    );

    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("viewBox", "0 0 340 340");

    for (const label of [
      "Boozy",
      "Refreshing",
      "Sweet",
      "Dry",
      "Bitter",
      "Tart",
      "Weight",
      "Complexity",
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }

    const complexityLabel = screen.getByText("Complexity");
    const scoreTen = screen.getByText("10");

    const labelX = Number(complexityLabel.getAttribute("x"));
    const labelY = Number(complexityLabel.getAttribute("y"));
    const scoreX = Number(scoreTen.getAttribute("x"));
    const scoreY = Number(scoreTen.getAttribute("y"));

    // Center is 170, 170; Complexity label is at radius 126, score 10 should be inward at radius 82
    const labelDist = Math.hypot(labelX - 170, labelY - 170);
    const scoreDist = Math.hypot(scoreX - 170, scoreY - 170);
    expect(labelDist).toBeCloseTo(126, 0);
    expect(scoreDist).toBeCloseTo(82, 0);
    expect(Math.hypot(labelX - scoreX, labelY - scoreY)).toBeGreaterThan(35);
  });
});

describe("FlavorScatter rendering", () => {
  it("renders canonical accented names and 10/10 complexity callout on desktop", () => {
    mockIsMobile = false;
    render(<FlavorScatter />);

    expect(screen.getByText("Fuego y Humo")).toBeInTheDocument();
    expect(screen.getByText("Piña Fantasma")).toBeInTheDocument();
    expect(screen.getByText("Sueño")).toBeInTheDocument();
    expect(screen.getByText("Mabí")).toBeInTheDocument();
    expect(screen.getByText("El Sazón")).toBeInTheDocument();
    expect(screen.getByText("Mabí NA")).toBeInTheDocument();
    expect(screen.getByText("Highest complexity: 10/10")).toBeInTheDocument();
  });

  it("renders canonical drink.id badges (15 for Guarapo, 14 for Mabí NA) on mobile", () => {
    mockIsMobile = true;
    const { container } = render(<FlavorScatter />);

    const guarapoBtn = screen.getByRole("button", { name: /Guarapo/ });
    expect(guarapoBtn).toHaveTextContent("15");

    const mabiNaBtn = screen.getByRole("button", { name: /Mabí NA/ });
    expect(mabiNaBtn).toHaveTextContent("14");

    // Verify SVG dot labels also include 15 and 14
    const svgTexts = Array.from(container.querySelectorAll("svg text")).map(
      (el) => el.textContent
    );
    expect(svgTexts).toContain("15");
    expect(svgTexts).toContain("14");
  });
});

describe("DimensionalHeatmap & DimensionalSection", () => {
  it("uses role=region on mobile heatmap wrapper and exposes 15 accessible buttons", () => {
    mockIsMobile = true;
    render(<DimensionalHeatmap onSelectDrink={mockOpenDrinkModal} />);

    expect(
      screen.getByRole("region", { name: /Compact dimensional scores/i })
    ).toBeInTheDocument();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(15);

    fireEvent.click(buttons[0]);
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(drinks[0].id);
  });

  it("wires openDrinkModal to DimensionalHeatmap and renders accurate ranges in DimensionalSection", () => {
    mockIsMobile = false;
    render(<DimensionalSection />);

    expect(screen.getAllByText("(0 - 8)").length).toBeGreaterThanOrEqual(3); // Boozy, Bitter, Tart
    expect(screen.getAllByText("(2 - 8)").length).toBeGreaterThanOrEqual(1); // Sweet
    expect(screen.getAllByText("(1 - 7)").length).toBeGreaterThanOrEqual(1); // Dry
    expect(screen.getAllByText("(1 - 10)").length).toBeGreaterThanOrEqual(1); // Complexity
    expect(screen.getAllByText(/Piña Fantasma/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Guarapo y Lima/).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/Piña Colada/)).not.toBeInTheDocument();

    const rowButtons = screen.getAllByRole("button");
    expect(rowButtons.length).toBeGreaterThanOrEqual(15);
    fireEvent.click(rowButtons[0]);
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(1);
  });
});
