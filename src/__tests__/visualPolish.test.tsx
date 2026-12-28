import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { HeroSection } from "@/components/sections/HeroSection";
import { PhilosophySection } from "@/components/sections/PhilosophySection";
import { DimensionalSection, DIMENSION_NARRATIVES } from "@/components/sections/DimensionalSection";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { Footer } from "@/components/ui/Footer";
import { drinks } from "@/data/drinks";
import { DrinkNavigationProvider } from "@/hooks/useDrinkNavigation";

class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = "";
  readonly thresholds: ReadonlyArray<number> = [];
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  takeRecords = vi.fn(() => []);
}

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  window.scrollTo = vi.fn();
  if (!Element.prototype.animate) {
    Element.prototype.animate = vi.fn().mockReturnValue({
      cancel: vi.fn(),
      finish: vi.fn(),
      pause: vi.fn(),
      play: vi.fn(),
      onfinish: null,
      finished: Promise.resolve(),
    }) as unknown as typeof Element.prototype.animate;
  }
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Visual polish: hairline dividers and typographic ranges", () => {
  it("HeroSection separates metadata with a neutral hairline instead of a dot", () => {
    const { container } = render(<HeroSection />);

    expect(container.textContent).not.toContain("\u00b7");
    expect(container.querySelector("span.w-1.h-1.rounded-full")).toBeNull();

    const hairline = container.querySelector('span[aria-hidden="true"].w-px.bg-border');
    expect(hairline).not.toBeNull();
  });

  it("PhilosophySection renders a responsive list with neutral hairlines and no middots", () => {
    const { container, getByText } = render(<PhilosophySection />);

    expect(getByText("Technique-forward")).toBeInTheDocument();
    expect(getByText("Story-driven")).toBeInTheDocument();
    expect(getByText("Family-rooted")).toBeInTheDocument();
    expect(container.textContent).not.toContain("\u00b7");

    const hairlines = container.querySelectorAll('li[aria-hidden="true"].w-px.bg-border');
    expect(hairlines).toHaveLength(2);
  });

  it("DrinkModal separates service style, glass type, and garnish with hairlines instead of dots", () => {
    const drink = drinks[0];
    const { container, getByTestId } = render(
      <DrinkModal drink={drink} onClose={vi.fn()} />
    );

    expect(container.textContent).not.toContain("\u00b7");

    const metadataRow = getByTestId("drink-modal-service-metadata");
    expect(metadataRow.querySelector(".rounded-full")).toBeNull();

    const hairlines = metadataRow.querySelectorAll('span[aria-hidden="true"].w-px.bg-border');
    expect(hairlines).toHaveLength(drink.visual.garnish ? 2 : 1);
  });

  it("Footer replaces middot separators with neutral hairlines while preserving dynamic drink dots", () => {
    const { container, getByText } = render(<Footer />);

    expect(getByText(`${drinks.length}-Drink R&D Collection`)).toBeInTheDocument();
    expect(getByText("Family roots: Samaná & Tenares")).toBeInTheDocument();
    expect(container.textContent).not.toContain("\u00b7");
    expect(container.querySelectorAll("[data-footer-dot]")).toHaveLength(drinks.length);
    expect(container.querySelectorAll(".rounded-full:not([data-footer-dot])")).toHaveLength(0);

    const hairlines = container.querySelectorAll('span[aria-hidden="true"].w-px.bg-border');
    expect(hairlines).toHaveLength(5);
  });

  it("DimensionalSection renders computed ranges with tabular-nums and top hairlines instead of left accent bars", () => {
    const { container } = render(
      <DrinkNavigationProvider>
        <DimensionalSection />
      </DrinkNavigationProvider>
    );

    expect(container.querySelector(".border-l-2")).toBeNull();
    expect(container.querySelectorAll(".border-t.border-border\\/60")).toHaveLength(
      DIMENSION_NARRATIVES.length
    );

    const expectedRanges = DIMENSION_NARRATIVES.map((step) => `(${step.range})`);

    const rangeSpans = Array.from(container.querySelectorAll("span.tabular-nums"));
    // Both desktop and mobile blocks render all dimension ranges
    expect(rangeSpans).toHaveLength(DIMENSION_NARRATIVES.length * 2);

    const renderedRanges = rangeSpans.map((el) => el.textContent?.trim());
    expect(renderedRanges.slice(0, DIMENSION_NARRATIVES.length)).toEqual(expectedRanges);
    expect(renderedRanges.slice(DIMENSION_NARRATIVES.length)).toEqual(expectedRanges);
    for (const rangeText of renderedRanges) {
      expect(rangeText).not.toContain("--");
    }
  });
});
