import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import {
  FlavorScatter,
  computeDesktopHitRadii,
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
  it("FlavorScatter desktop ensures clickable >= 13 SVG radius targets without overlapping neighbors", () => {
    mockMatchMedia(false);
    const onSelectDrink = vi.fn();
    const { container } = render(
      <FlavorScatter onSelectDrink={onSelectDrink} selectedId={null} />,
    );
    const dotGroups = Array.from(container.querySelectorAll('g[role="button"]'));
    expect(dotGroups).toHaveLength(drinks.length);

    const renderedTargets: { cx: number; cy: number; r: number }[] = [];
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
        expandedCount++;
      } else {
        expect(hitCircle).toBeNull();
      }

      const cx = Number(visibleCircle?.getAttribute("cx"));
      const cy = Number(visibleCircle?.getAttribute("cy"));
      const effectiveR = hitCircle ? Number(hitCircle.getAttribute("r")) : visibleR;
      expect(effectiveR).toBeGreaterThanOrEqual(13);
      expect(effectiveR).toBeGreaterThanOrEqual(visibleR);
      renderedTargets.push({ cx, cy, r: effectiveR });
    }
    expect(expandedCount).toBeGreaterThan(0);

    for (let i = 0; i < renderedTargets.length; i++) {
      for (let j = i + 1; j < renderedTargets.length; j++) {
        const dist = Math.hypot(
          renderedTargets[i].cx - renderedTargets[j].cx,
          renderedTargets[i].cy - renderedTargets[j].cy,
        );
        expect(renderedTargets[i].r + renderedTargets[j].r).toBeLessThanOrEqual(dist);
      }
    }

    const guarapo = dotGroups.find((g) =>
      g.getAttribute("aria-label")?.startsWith("Guarapo"),
    );
    expect(guarapo).toBeDefined();
    fireEvent.click(guarapo!);
    expect(onSelectDrink).toHaveBeenCalledWith(15);
  });

  it("computeDesktopHitRadii expands small dots without shrinking any dot below its visible radius or overlapping neighbors", () => {
    // Two small dots 20 SVG units apart (< 26): each caps at 10 so sum <= 20
    const symmetric = computeDesktopHitRadii([
      { x: 0, y: 0, r: 8 },
      { x: 20, y: 0, r: 8 },
    ]);
    expect(symmetric[0]).toBe(10);
    expect(symmetric[1]).toBe(10);
    expect(symmetric[0] + symmetric[1]).toBeLessThanOrEqual(20);

    // Small dot next to large dot (r >= 13) 21 units apart (visually overlapping by 1 unit):
    // neither dot shrinks below its visible radius and small dot does not expand into the large dot
    const closeLargePair = computeDesktopHitRadii([
      { x: 0, y: 0, r: 8 },
      { x: 21, y: 0, r: 14 },
    ]);
    expect(closeLargePair[0]).toBe(8);
    expect(closeLargePair[1]).toBe(14);

    // Small dot next to large dot 28 units apart (2-unit visual gap):
    // large dot keeps its full visible radius 18; small dot expands to 10 without overlapping
    const spacedLargePair = computeDesktopHitRadii([
      { x: 0, y: 0, r: 8 },
      { x: 28, y: 0, r: 18 },
    ]);
    expect(spacedLargePair[0]).toBe(10);
    expect(spacedLargePair[1]).toBe(18);
    expect(spacedLargePair[0] + spacedLargePair[1]).toBeLessThanOrEqual(28);

    // Well-spaced small dots (27.5 units apart, like Guarapo & Chinola) both reach 13
    const spaced = computeDesktopHitRadii([
      { x: 110, y: 80, r: 9.2 },
      { x: 137.5, y: 80, r: 10.4 },
    ]);
    expect(spaced[0]).toBe(13);
    expect(spaced[1]).toBe(13);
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
