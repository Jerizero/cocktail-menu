import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DimensionalSection } from "@/components/sections/DimensionalSection";
import { DimensionalHeatmap } from "@/components/charts/DimensionalHeatmap";
import { FlavorScatter } from "@/components/charts/FlavorScatter";
import { SpiritBars } from "@/components/charts/SpiritBars";
import { DRMap } from "@/components/ui/DRMap";
import {
  DrinkNavigationProvider,
  useDrinkNavigation,
} from "@/hooks/useDrinkNavigation";
import { drinks } from "@/data/drinks";

const mockMatchMedia = (isMobile: boolean) => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: query.includes("max-width") ? isMobile : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

class MockIntersectionObserver implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds = [];
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  takeRecords = vi.fn(() => []);
}

beforeEach(() => {
  mockMatchMedia(false);
  globalThis.IntersectionObserver = MockIntersectionObserver;
});

describe("DimensionalSection heatmap wiring", () => {
  const PendingDrinkReader = () => {
    const { pendingDrinkId } = useDrinkNavigation();
    return <div data-testid="pending-drink">{pendingDrinkId ?? "none"}</div>;
  };

  it("wires desktop heatmap row click and keyboard activation to openDrinkModal", () => {
    mockMatchMedia(false);
    render(
      <DrinkNavigationProvider>
        <DimensionalSection />
        <PendingDrinkReader />
      </DrinkNavigationProvider>,
    );

    const groups = screen.getAllByRole("group");
    expect(groups.length).toBeGreaterThan(0);

    const rowButtons = screen.getAllByRole("button", { name: /^Chinola:/i });
    expect(rowButtons.length).toBeGreaterThan(0);

    fireEvent.click(rowButtons[0]);
    expect(screen.getByTestId("pending-drink")).toHaveTextContent("2");

    const negroniRow = screen.getAllByRole("button", { name: /^Negroni:/i })[0];
    fireEvent.keyDown(negroniRow, { key: "Enter" });
    expect(screen.getByTestId("pending-drink")).toHaveTextContent("5");

    const suenoRow = screen.getAllByRole("button", { name: /^Sueno:/i })[0];
    fireEvent.keyDown(suenoRow, { key: " " });
    expect(screen.getByTestId("pending-drink")).toHaveTextContent("1");
  });

  it("wires mobile heatmap card clicks to openDrinkModal", () => {
    mockMatchMedia(true);
    const { container } = render(
      <DrinkNavigationProvider>
        <DimensionalSection />
        <PendingDrinkReader />
      </DrinkNavigationProvider>,
    );

    const chinolaCard = Array.from(container.querySelectorAll("button")).find(
      (btn) => btn.textContent?.includes("Chinola"),
    );
    expect(chinolaCard).toBeDefined();

    fireEvent.click(chinolaCard!);
    expect(screen.getByTestId("pending-drink")).toHaveTextContent("2");
  });
});

describe("DimensionalHeatmap accessibility and conditional interactivity", () => {
  it("uses role=group on desktop and omits button semantics when onSelectDrink is not provided", () => {
    mockMatchMedia(false);
    const { container } = render(<DimensionalHeatmap />);

    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("role", "group");
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
  });

  it("exposes 15 focusable button rows on desktop when onSelectDrink is provided", () => {
    mockMatchMedia(false);
    const onSelectDrink = vi.fn();
    const { container } = render(
      <DimensionalHeatmap onSelectDrink={onSelectDrink} />,
    );

    expect(container.querySelector("svg")).toHaveAttribute("role", "group");
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(drinks.length);

    fireEvent.keyDown(buttons[0], { key: "Enter" });
    expect(onSelectDrink).toHaveBeenCalledWith(drinks[0].id);
  });

  it("uses role=group on mobile and renders static divs when onSelectDrink is omitted", () => {
    mockMatchMedia(true);
    const { container } = render(<DimensionalHeatmap />);

    expect(container.querySelector('[role="group"]')).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("renders 15 interactive button cards on mobile when onSelectDrink is provided", () => {
    mockMatchMedia(true);
    const onSelectDrink = vi.fn();
    const { container } = render(
      <DimensionalHeatmap onSelectDrink={onSelectDrink} />,
    );

    expect(container.querySelector('[role="group"]')).toBeInTheDocument();
    expect(container.querySelector('[role="img"]')).toBeNull();
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(drinks.length);

    fireEvent.click(buttons[1]);
    expect(onSelectDrink).toHaveBeenCalledWith(drinks[1].id);
  });
});

describe("FlavorScatter accessibility", () => {
  it("uses role=group and exposes aria-pressed on desktop dots", () => {
    mockMatchMedia(false);
    const onSelectDrink = vi.fn();
    const { container } = render(
      <FlavorScatter onSelectDrink={onSelectDrink} selectedId={2} />,
    );

    expect(container.querySelector("svg")).toHaveAttribute("role", "group");
    expect(container.querySelector('[role="img"]')).toBeNull();

    const dots = screen.getAllByRole("button");
    expect(dots).toHaveLength(drinks.length);

    const chinolaDot = screen.getByRole("button", { name: /^Chinola:/i });
    expect(chinolaDot).toHaveAttribute("aria-pressed", "true");

    const suenoDot = screen.getByRole("button", { name: /^Sueno:/i });
    expect(suenoDot).toHaveAttribute("aria-pressed", "false");
  });

  it("uses role=group and exposes keyboard/ARIA semantics on all 15 mobile dots", () => {
    mockMatchMedia(true);
    const onSelectDrink = vi.fn();
    const { container } = render(
      <FlavorScatter onSelectDrink={onSelectDrink} selectedId={5} />,
    );

    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("role", "group");
    expect(container.querySelector('[role="img"]')).toBeNull();

    const svgDots = svg?.querySelectorAll('g[role="button"]');
    expect(svgDots).toHaveLength(drinks.length);

    svgDots?.forEach((dot) => {
      expect(dot).toHaveAttribute("tabindex", "0");
      expect(dot.getAttribute("aria-label")).toMatch(/Sweet \d+, Dry \d+/);
      expect(dot.getAttribute("aria-pressed")).toMatch(/^(true|false)$/);
    });

    const negroniDot = svg?.querySelector('g[aria-label^="Negroni:"]');
    expect(negroniDot).toHaveAttribute("aria-pressed", "true");

    fireEvent.keyDown(negroniDot!, { key: "Enter" });
    expect(onSelectDrink).toHaveBeenCalledWith(5);

    const suenoDot = svg?.querySelector('g[aria-label^="Sueno:"]');
    fireEvent.keyDown(suenoDot!, { key: " " });
    expect(onSelectDrink).toHaveBeenCalledWith(1);
  });

  it("omits interactive role and tabIndex on mobile dots when onSelectDrink is absent", () => {
    mockMatchMedia(true);
    const { container } = render(<FlavorScatter />);

    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("role", "group");
    expect(svg?.querySelectorAll('g[role="button"]')).toHaveLength(0);
    expect(svg?.querySelectorAll('g[tabindex="0"]')).toHaveLength(0);
  });
});

describe("SpiritBars accessibility", () => {
  it("uses role=group on the donut SVG and exposes aria-pressed on arcs", () => {
    const onHighlight = vi.fn();
    const { container } = render(
      <SpiritBars highlightSpirit="rum" onHighlight={onHighlight} />,
    );

    const svg = container.querySelector("svg");
    expect(svg).toHaveAttribute("role", "group");
    expect(container.querySelector('[role="img"]')).toBeNull();

    const arcButtons = svg?.querySelectorAll('g[role="button"]');
    expect(arcButtons?.length).toBeGreaterThan(0);

    const rumArc = svg?.querySelector('g[aria-label^="Rum:"]');
    expect(rumArc).toHaveAttribute("aria-pressed", "true");

    const ginArc = svg?.querySelector('g[aria-label^="Gin:"]');
    expect(ginArc).toHaveAttribute("aria-pressed", "false");

    fireEvent.keyDown(ginArc!, { key: "Enter" });
    expect(onHighlight).toHaveBeenCalledWith("gin");
  });
});

describe("DRMap focus accessibility", () => {
  it("uses focus-visible styling without unconditional outline-none and toggles regions by keyboard", () => {
    const onSelectRegion = vi.fn();
    const { container } = render(
      <DRMap activeRegion="samana" onSelectRegion={onSelectRegion} />,
    );

    expect(container.querySelector("svg")).toHaveAttribute("role", "group");

    const samana = screen.getByRole("button", { name: /Samaná region/i });
    const tenares = screen.getByRole("button", { name: /Tenares region/i });

    expect(samana).toHaveAttribute("aria-pressed", "true");
    expect(tenares).toHaveAttribute("aria-pressed", "false");

    // Must not have unconditional outline-none without focus-visible styling
    expect(samana.getAttribute("class")).toContain("focus-visible:outline-2");
    expect(samana.getAttribute("class")).not.toMatch(/(^|\s)outline-none(\s|$)/);
    expect(tenares.getAttribute("class")).toContain("focus-visible:outline-2");
    expect(tenares.getAttribute("class")).not.toMatch(/(^|\s)outline-none(\s|$)/);

    fireEvent.keyDown(samana, { key: "Enter" });
    expect(onSelectRegion).toHaveBeenCalledWith(null);

    fireEvent.keyDown(tenares, { key: " " });
    expect(onSelectRegion).toHaveBeenCalledWith("tenares");

    fireEvent.keyDown(samana, { key: "Escape" });
    expect(onSelectRegion).toHaveBeenCalledWith(null);
  });
});
