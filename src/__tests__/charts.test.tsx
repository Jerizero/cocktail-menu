import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { drinks } from "@/data/drinks";
import { DIMENSIONS, SHORT_NAMES, DIMENSION_STATS, getShortName, getDimensionStats, getHighestComplexityDrink, getLightestRefreshingDrink } from "@/lib/chart-data";
import { DrinkRadar } from "@/components/charts/DrinkRadar";
import {
  FlavorScatter,
  SCATTER_UNSELECTED_MOBILE_TEXT,
  SCATTER_UNSELECTED_OPACITY,
  computeLabelPlacements,
  getPosition,
  estimateLabelRect,
} from "@/components/charts/FlavorScatter";
import { DimensionalHeatmap } from "@/components/charts/DimensionalHeatmap";
import { DimensionalSection } from "@/components/sections/DimensionalSection";
import { DRMap } from "@/components/ui/DRMap";
import { SpiritBars } from "@/components/charts/SpiritBars";

const mockOpenDrinkModal = vi.fn();
let mockIsMobile = false;

vi.mock("@/hooks/useDrinkNavigation", () => ({
  useDrinkNavigation: () => ({ pendingDrinkId: null, openDrinkModal: mockOpenDrinkModal, clearPendingDrink: vi.fn() }),
}));
vi.mock("@/hooks/useIsMobile", () => ({ useIsMobile: () => mockIsMobile }));
vi.mock("@/hooks/useReducedMotion", () => ({ useReducedMotion: () => true }));

const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

beforeEach(() => {
  mockIsMobile = false;
  mockOpenDrinkModal.mockClear();
  globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} } as unknown as typeof IntersectionObserver;
});

describe("chart-data", () => {
  it("exports all 8 dimensions, canonical accented short names, and computed stats", () => {
    expect(DIMENSIONS.map((d) => d.key)).toEqual(["boozy", "refreshing", "sweet", "dry", "bitter", "tart", "weight", "complexity"]);
    expect([SHORT_NAMES[1], SHORT_NAMES[4], SHORT_NAMES[6], SHORT_NAMES[8], SHORT_NAMES[11], SHORT_NAMES[14]]).toEqual([
      "Sueño", "Mabí", "Fuego y Humo", "El Sazón", "Piña Fantasma", "Mabí NA",
    ]);
    for (const drink of drinks) expect(getShortName(drink)).toBe(SHORT_NAMES[drink.id]);
    expect(Object.fromEntries(DIMENSIONS.map((d) => [d.key, DIMENSION_STATS[d.key].rangeLabel]))).toEqual({
      boozy: "0 - 8", refreshing: "1 - 9", sweet: "2 - 8", dry: "1 - 7",
      bitter: "0 - 8", tart: "0 - 8", weight: "2 - 9", complexity: "1 - 10",
    });
    expect(DIMENSION_STATS.dry.maxDrinks.map((d) => d.id)).toEqual(expect.arrayContaining([4, 5]));
    expect(DIMENSION_STATS.bitter.minDrinks.map((d) => d.id)).toEqual([15]);
    expect(DIMENSION_STATS.complexity.minDrinks.map((d) => d.id)).toEqual([15]);
    expect(DIMENSION_STATS.complexity.maxDrinks.map((d) => d.id)).toEqual([1]);
    expect(getDimensionStats("boozy", drinks).minDrinks.map((d) => d.id)).toEqual([15, 14]);
    expect(getHighestComplexityDrink(drinks)).toMatchObject({ id: 1, name: "Sueño Clarificado", dimensions: { complexity: 10 } });
    expect(getLightestRefreshingDrink(drinks)).toMatchObject({ id: 2, dimensions: { weight: 2, refreshing: 9 } });
  });
});

describe("FlavorScatter", () => {
  it("places all 15 labels with zero label-dot and zero label-label overlap", () => {
    const placements = computeLabelPlacements();
    expect(placements).toHaveLength(drinks.length);
    const labels = placements.map((p) => {
      const name = getShortName(drinks.find((d) => d.id === p.drinkId)!);
      return { name, rect: estimateLabelRect(p.x, p.y, p.anchor, name) };
    });
    const dots = drinks.map((d) => {
      const p = getPosition(d);
      return { id: d.id, rect: { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 } };
    });
    for (const l of labels) for (const dot of dots) expect(overlaps(l.rect, dot.rect), `"${l.name}" overlaps dot ${dot.id}`).toBe(false);
    for (let i = 0; i < labels.length; i++)
      for (let j = i + 1; j < labels.length; j++)
        expect(overlaps(labels[i].rect, labels[j].rect), `"${labels[i].name}" overlaps "${labels[j].name}"`).toBe(false);
  });

  it("renders accented names and 10/10 callout on desktop, and canonical drink.id badges on mobile", () => {
    const { unmount } = render(<FlavorScatter />);
    for (const text of ["Fuego y Humo", "Piña Fantasma", "Sueño", "Mabí", "El Sazón", "Mabí NA", "Highest complexity: 10/10"])
      expect(screen.getByText(text)).toBeInTheDocument();
    unmount();
    mockIsMobile = true;
    const { container } = render(<FlavorScatter />);
    expect(screen.getByRole("button", { name: /Guarapo/ })).toHaveTextContent("15");
    expect(screen.getByRole("button", { name: /Mabí NA/ })).toHaveTextContent("14");
    expect(Array.from(container.querySelectorAll("svg text")).map((el) => el.textContent)).toEqual(expect.arrayContaining(["15", "14"]));
  });

  it("keeps labels readable on selection and uses --chart-grid for axis lines", () => {
    const { container: desktopContainer, unmount } = render(<FlavorScatter selectedId={1} />);
    const desktopLines = Array.from(desktopContainer.querySelectorAll("svg > g > line"));
    expect(desktopLines.length).toBeGreaterThanOrEqual(2);
    for (const line of desktopLines) expect(line).toHaveAttribute("stroke", "var(--chart-grid)");
    const desktopDotTexts = Array.from(desktopContainer.querySelectorAll('svg g[role="button"] text'));
    expect(desktopDotTexts).toHaveLength(0);
    const desktopUnselectedDots = Array.from(desktopContainer.querySelectorAll('svg g[role="button"][aria-pressed="false"] [data-shape]'));
    expect(desktopUnselectedDots.length).toBeGreaterThan(0);
    for (const marker of desktopUnselectedDots) {
      expect(marker).toHaveAttribute("fill-opacity", String(SCATTER_UNSELECTED_OPACITY));
    }
    const desktopTexts = Array.from(desktopContainer.querySelectorAll("svg text"));
    expect(desktopTexts.length).toBeGreaterThan(0);
    expect(desktopTexts.every((t) => t.getAttribute("fill") !== "#FFFBEB")).toBe(true);
    unmount();

    mockIsMobile = true;
    const { container: mobileContainer } = render(<FlavorScatter selectedId={1} />);
    const mobileLines = Array.from(mobileContainer.querySelectorAll("svg > g > line"));
    expect(mobileLines.length).toBeGreaterThanOrEqual(2);
    for (const line of mobileLines) expect(line).toHaveAttribute("stroke", "var(--chart-grid)");
    const mobileUnselectedDots = Array.from(mobileContainer.querySelectorAll('svg g [data-shape][fill-opacity]')).filter(
      (c) => c.getAttribute("fill-opacity") !== "1"
    );
    expect(mobileUnselectedDots.length).toBe(drinks.length - 1);
    for (const marker of mobileUnselectedDots) {
      expect(marker).toHaveAttribute("fill-opacity", String(SCATTER_UNSELECTED_OPACITY));
    }
    const idTexts = Array.from(mobileContainer.querySelectorAll("svg g > text"));
    const selectedLabel = idTexts.find((t) => t.textContent === "1");
    const unselectedLabel = idTexts.find((t) => t.textContent === "2");
    expect(selectedLabel).toHaveAttribute("fill", "#FFFBEB");
    expect(unselectedLabel).toHaveAttribute("fill", SCATTER_UNSELECTED_MOBILE_TEXT);
  });
});

describe("DrinkRadar & DimensionalHeatmap", () => {
  it("renders 340x340 DrinkRadar with all 8 labels and monotonic score radii clear of axis labels", () => {
    const { container } = render(<DrinkRadar dimensions={{ ...drinks.find((d) => d.id === 1)!.dimensions, sweet: 8 }} color="#C45C26" animate={false} />);
    expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 340 340");
    for (const poly of Array.from(container.querySelectorAll("svg polygon"))) {
      expect(poly).toHaveAttribute("stroke", "var(--chart-grid)");
    }
    for (const line of Array.from(container.querySelectorAll("svg line"))) {
      expect(line).toHaveAttribute("stroke", "var(--chart-grid)");
    }
    for (const d of DIMENSIONS) expect(screen.getByText(d.label)).toBeInTheDocument();
    const [label, score10, score8] = [screen.getByText("Complexity"), screen.getByText("10"), screen.getByText("8")];
    const [lx, ly, sx, sy, s8x, s8y] = [label.getAttribute("x"), label.getAttribute("y"), score10.getAttribute("x"), score10.getAttribute("y"), score8.getAttribute("x"), score8.getAttribute("y")].map(Number);
    expect(Math.hypot(lx - 170, ly - 170)).toBeCloseTo(134, 0);
    expect(Math.hypot(sx - 170, sy - 170)).toBeCloseTo(108, 0);
    expect(Math.hypot(sx - 170, sy - 170)).toBeGreaterThan(Math.hypot(s8x - 170, s8y - 170));
    expect(Math.hypot(lx - sx, ly - sy)).toBeGreaterThan(24);
  });

  it("renders widened DimensionalHeatmap spacing and canonical accented row labels", () => {
    const { container } = render(<DimensionalHeatmap />);
    const svg = container.querySelector("svg");
    expect(svg).toHaveClass("max-w-[780px]");
    const viewBoxWidth = Number(svg?.getAttribute("viewBox")?.split(" ")[2]);
    const headerXs = DIMENSIONS.map((d) => Number(screen.getByText(d.label).getAttribute("x")));
    const colSteps = headerXs.slice(1).map((x, i) => x - headerXs[i]);
    for (const step of colSteps) expect(step).toBeGreaterThanOrEqual(76);
    expect(viewBoxWidth).toBeGreaterThanOrEqual(DIMENSIONS.length * colSteps[0] + 116);
    for (const drink of drinks) {
      expect(screen.getByText(getShortName(drink))).toBeInTheDocument();
    }
  });

  it("uses role=group on mobile heatmap and wires openDrinkModal and computed ranges in DimensionalSection", () => {
    mockIsMobile = true;
    const { unmount } = render(<DimensionalHeatmap onSelectDrink={mockOpenDrinkModal} />);
    expect(screen.getByRole("group", { name: /Compact dimensional scores/i })).toBeInTheDocument();
    const mobileBtns = screen.getAllByRole("button");
    expect(mobileBtns).toHaveLength(15);
    fireEvent.click(mobileBtns[0]);
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(drinks[0].id);
    unmount();
    mockIsMobile = false;
    mockOpenDrinkModal.mockClear();
    render(<DimensionalSection />);
    for (const [text, min] of [["(0 - 8)", 3], ["(2 - 8)", 1], ["(1 - 7)", 1], ["(1 - 10)", 1]] as const)
      expect(screen.getAllByText(text).length).toBeGreaterThanOrEqual(min);
    expect(screen.getAllByText(/Piña Fantasma/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Guarapo y Lima/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("button", { name: "View Guarapo y Lima" })[0].querySelector("span")).toHaveClass("truncate", "min-w-0");
    expect(screen.queryByText(/Piña Colada/)).not.toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Sueño" })[0]);
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(1);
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
    const centerGroup = screen.getByTestId("spirit-donut-center");
    const centerTexts = Array.from(centerGroup.querySelectorAll("text")).map((el) => el.textContent?.trim() ?? "");
    expect(centerTexts).toEqual(["10", "Spirits", "13 Drinks", "16 spirit uses"]);
    expect(drinksLabel.textContent).not.toContain("·");
    expect(usesLabel.textContent).not.toContain("·");
  });
});
