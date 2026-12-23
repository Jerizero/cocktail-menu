import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import {
  FlavorScatter,
  findNearestDesktopDotIndex,
} from "@/components/charts/FlavorScatter";
import { drinks } from "@/data/drinks";
import { DRMap } from "@/components/ui/DRMap";
import { RnDSection } from "@/components/sections/RnDSection";
import { FlavorMapSection } from "@/components/sections/FlavorMapSection";
import { DrinkNavigationProvider } from "@/hooks/useDrinkNavigation";

function mockMatchMedia(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

class MockIntersectionObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

beforeEach(() => {
  mockMatchMedia(false);
  globalThis.IntersectionObserver =
    MockIntersectionObserver as unknown as typeof IntersectionObserver;
});

describe("WCAG 2.2 SC 2.5.8 target size enforcement", () => {
  it("FlavorScatter desktop enforces clickable >= 13 SVG radius targets for every dot", () => {
    mockMatchMedia(false);
    const onSelectDrink = vi.fn();
    const { container } = render(
      <FlavorScatter onSelectDrink={onSelectDrink} selectedId={null} />,
    );
    const dotGroups = Array.from(container.querySelectorAll('g[role="button"]'));
    expect(dotGroups).toHaveLength(drinks.length);

    let expandedCount = 0;
    for (let i = 0; i < dotGroups.length; i++) {
      const group = dotGroups[i];
      const drink = drinks[i];
      const visibleR = 8 + (drink.dimensions.complexity / 10) * 12;

      const visibleCircle = group.querySelector('circle:not([fill="transparent"])');
      expect(visibleCircle).not.toBeNull();
      expect(visibleCircle?.getAttribute("pointer-events")).not.toBe("none");

      const hitCircle = group.querySelector('circle[fill="transparent"]');

      if (visibleR < 13) {
        expect(hitCircle).not.toBeNull();
        expect(Number(hitCircle?.getAttribute("r"))).toBe(13);
        expandedCount++;
      } else {
        expect(hitCircle).toBeNull();
      }

      const effectiveR = hitCircle ? Number(hitCircle.getAttribute("r")) : visibleR;
      expect(effectiveR).toBe(Math.max(visibleR, 13));
      expect(effectiveR).toBeGreaterThanOrEqual(13);
    }
    expect(expandedCount).toBeGreaterThan(0);

    const guarapo = dotGroups.find((g) =>
      g.getAttribute("aria-label")?.startsWith("Guarapo"),
    );
    const chinola = dotGroups.find((g) =>
      g.getAttribute("aria-label")?.startsWith("Chinola"),
    );
    expect(guarapo).toBeDefined();
    expect(chinola).toBeDefined();
    fireEvent.click(guarapo!);
    expect(onSelectDrink).toHaveBeenCalledWith(15);

    // Verify coordinate-based nearest-dot resolution when SVG CTM is available
    const svg = container.querySelector("svg") as SVGSVGElement;
    const plotG = svg.querySelector("g[transform]") as SVGGElement;
    const guarapoCircle = guarapo!.querySelector('circle:not([fill="transparent"])');
    const gx = Number(guarapoCircle?.getAttribute("cx"));
    const gy = Number(guarapoCircle?.getAttribute("cy"));
    (svg as unknown as { createSVGPoint: () => { x: number; y: number; matrixTransform: () => { x: number; y: number } } }).createSVGPoint = () => {
      const pt = { x: 0, y: 0, matrixTransform: () => ({ x: pt.x, y: pt.y }) };
      return pt;
    };
    (plotG as unknown as { getScreenCTM: () => { inverse: () => object } }).getScreenCTM = () => ({
      inverse: () => ({}),
    });
    // Clicking with pointer coordinates at Guarapo resolves to Guarapo (id 15) even if fired on Chinola's <g>
    fireEvent.click(chinola!, { clientX: gx, clientY: gy });
    expect(onSelectDrink).toHaveBeenLastCalledWith(15);
  });

  it("findNearestDesktopDotIndex keeps full >= 13 hit targets and resolves overlaps to painted discs or nearest dot", () => {
    // Small/small pair 20 SVG units apart (< 26): both keep full r=13 targets,
    // and overlapping halo resolves to the nearer dot
    const smallPair = [
      { x: 0, y: 0, r: 8 },
      { x: 20, y: 0, r: 8 },
    ];
    expect(findNearestDesktopDotIndex(-12, 0, smallPair)).toBe(0);
    expect(findNearestDesktopDotIndex(9, 0, smallPair)).toBe(0);
    expect(findNearestDesktopDotIndex(11, 0, smallPair)).toBe(1);
    expect(findNearestDesktopDotIndex(32, 0, smallPair)).toBe(1);
    expect(findNearestDesktopDotIndex(-14, 0, smallPair)).toBe(-1);

    // Small/large pair 21 units apart (painted discs overlap by 1 unit):
    // direct hit inside large painted disc (9, 0) selects large dot even though
    // closer to small dot's center; overlap of both painted discs (7.5, 0) selects nearer center
    const closeLargePair = [
      { x: 0, y: 0, r: 8 },
      { x: 21, y: 0, r: 14 },
    ];
    expect(findNearestDesktopDotIndex(-12, 0, closeLargePair)).toBe(0);
    expect(findNearestDesktopDotIndex(7.5, 0, closeLargePair)).toBe(0);
    expect(findNearestDesktopDotIndex(9, 0, closeLargePair)).toBe(1);
    expect(findNearestDesktopDotIndex(34, 0, closeLargePair)).toBe(1);

    // Large/small pair 28 units apart (2-unit visual gap):
    // click inside large painted disc (16, 0) selects large dot; click in gap (19, 0) selects small dot
    const spacedLargePair = [
      { x: 0, y: 0, r: 18 },
      { x: 28, y: 0, r: 8 },
    ];
    expect(findNearestDesktopDotIndex(16, 0, spacedLargePair)).toBe(0);
    expect(findNearestDesktopDotIndex(19, 0, spacedLargePair)).toBe(1);
    expect(findNearestDesktopDotIndex(40, 0, spacedLargePair)).toBe(1);

    // Well-spaced small dots (27.5 units apart, like Guarapo & Chinola) both reach full r=13
    const spaced = [
      { x: 110, y: 80, r: 9.2 },
      { x: 137.5, y: 80, r: 10.4 },
    ];
    expect(findNearestDesktopDotIndex(97.5, 80, spaced)).toBe(0);
    expect(findNearestDesktopDotIndex(122.5, 80, spaced)).toBe(0);
    expect(findNearestDesktopDotIndex(125, 80, spaced)).toBe(1);
    expect(findNearestDesktopDotIndex(150, 80, spaced)).toBe(1);
  });

  it("DRMap wraps Samaná in an interactive group with a transparent strokeWidth=18 hit path", () => {
    const onSelectRegion = vi.fn();
    const { container } = render(
      <DRMap activeRegion={null} onSelectRegion={onSelectRegion} />,
    );
    const samanaGroup = container.querySelector(
      'g[role="button"][aria-label^="Samaná"]',
    );
    expect(samanaGroup).not.toBeNull();

    const hitPath = samanaGroup?.querySelector(
      'path[fill="transparent"][stroke="transparent"]',
    );
    expect(hitPath).not.toBeNull();
    expect(hitPath?.getAttribute("stroke-width")).toBe("18");

    fireEvent.click(samanaGroup!);
    expect(onSelectRegion).toHaveBeenCalledWith("samana");

    fireEvent.keyDown(samanaGroup!, { key: "Enter" });
    expect(onSelectRegion).toHaveBeenCalledTimes(2);
  });

  it("RnDSection renders all 15 drink buttons with min-h-6 py-1 inline-flex items-center", () => {
    const { container } = render(
      <DrinkNavigationProvider>
        <RnDSection />
      </DrinkNavigationProvider>,
    );
    const buttons = Array.from(container.querySelectorAll("button"));
    expect(buttons).toHaveLength(15);

    for (const btn of buttons) {
      expect(btn.className).toContain("min-h-6");
      expect(btn.className).toContain("py-1");
      expect(btn.className).toContain("inline-flex");
      expect(btn.className).toContain("items-center");
    }
  });

  it("FlavorMapSection renders View full recipe button with min-h-6 py-1 inline-flex items-center", async () => {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    const { container, findByRole } = render(
      <DrinkNavigationProvider>
        <FlavorMapSection />
      </DrinkNavigationProvider>,
    );
    const firstDot = container.querySelector('g[role="button"]');
    expect(firstDot).not.toBeNull();
    fireEvent.click(firstDot!);

    const recipeBtn = await findByRole("button", { name: /view full recipe/i });
    expect(recipeBtn.className).toContain("min-h-6");
    expect(recipeBtn.className).toContain("py-1");
    expect(recipeBtn.className).toContain("inline-flex");
    expect(recipeBtn.className).toContain("items-center");
  });
});
