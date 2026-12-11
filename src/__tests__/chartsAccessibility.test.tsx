import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { DimensionalHeatmap } from "@/components/charts/DimensionalHeatmap";
import { FlavorScatter } from "@/components/charts/FlavorScatter";
import { SpiritBars } from "@/components/charts/SpiritBars";

let mockIsMobile = false;

vi.mock("@/hooks/useIsMobile", () => ({
  useIsMobile: () => mockIsMobile,
}));

vi.mock("@/hooks/useReducedMotion", () => ({
  useReducedMotion: () => true,
}));

// Mock IntersectionObserver for framer-motion useInView
class MockIntersectionObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

beforeEach(() => {
  mockIsMobile = false;
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

describe("DimensionalHeatmap accessibility", () => {
  it("renders a semantic HTML table with caption, col/row headers, and no role=img on desktop", () => {
    const onSelectDrink = vi.fn();
    const { container } = render(
      <DimensionalHeatmap onSelectDrink={onSelectDrink} />,
    );

    expect(container.querySelector('[role="img"]')).toBeNull();
    const table = screen.getByRole("table");
    expect(table.querySelector("caption")).not.toBeNull();
    expect(table.querySelectorAll('th[scope="col"]').length).toBe(9);
    expect(table.querySelectorAll('th[scope="row"]').length).toBe(15);

    const rowButtons = within(table).getAllByRole("button");
    expect(rowButtons).toHaveLength(15);

    fireEvent.click(rowButtons[0]);
    expect(onSelectDrink).toHaveBeenCalledWith(1);
  });

  it("omits interactive row buttons when onSelectDrink is not provided on desktop", () => {
    const { container } = render(<DimensionalHeatmap />);
    expect(container.querySelectorAll("button")).toHaveLength(0);
    expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
  });

  it("renders a semantic list with conditional buttons and no role=img on mobile", () => {
    mockIsMobile = true;
    const onSelectDrink = vi.fn();
    const { container, rerender } = render(
      <DimensionalHeatmap onSelectDrink={onSelectDrink} />,
    );

    expect(container.querySelector('[role="img"]')).toBeNull();
    const list = screen.getByRole("list");
    expect(within(list).getAllByRole("listitem")).toHaveLength(15);
    const buttons = within(list).getAllByRole("button");
    expect(buttons).toHaveLength(15);

    fireEvent.click(buttons[1]);
    expect(onSelectDrink).toHaveBeenCalledWith(2);

    rerender(<DimensionalHeatmap />);
    expect(container.querySelectorAll("button")).toHaveLength(0);
  });
});

describe("FlavorScatter accessibility and non-color encoding", () => {
  it("renders desktop figure + svg role=group, category legend, 4 distinct shapes, and aria-pressed", () => {
    const onSelectDrink = vi.fn();
    const { container } = render(
      <FlavorScatter onSelectDrink={onSelectDrink} selectedId={7} />,
    );

    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(container.querySelector("figure")).not.toBeNull();
    const svgGroup = container.querySelector('svg[role="group"]');
    expect(svgGroup).not.toBeNull();
    expect(svgGroup?.getAttribute("aria-labelledby")).toBeTruthy();

    // Category legend has all 4 categories
    expect(screen.getByText("Aperitivos")).toBeInTheDocument();
    expect(screen.getByText("Carácter")).toBeInTheDocument();
    expect(screen.getByText("Fuertes")).toBeInTheDocument();
    expect(screen.getByText("Refrescantes")).toBeInTheDocument();

    // 4 distinct marker shapes present in the plot
    expect(svgGroup?.querySelector('[data-shape="circle"]')).not.toBeNull();
    expect(svgGroup?.querySelector('[data-shape="diamond"]')).not.toBeNull();
    expect(svgGroup?.querySelector('[data-shape="rounded-square"]')).not.toBeNull();
    expect(svgGroup?.querySelector('[data-shape="triangle"]')).not.toBeNull();

    // 15 dot controls with aria-pressed and category in aria-label
    const dots = within(svgGroup as unknown as HTMLElement).getAllByRole("button");
    expect(dots).toHaveLength(15);

    const cafecitoDot = dots.find((el) =>
      el.getAttribute("aria-label")?.includes("Cafecito, Carácter"),
    );
    expect(cafecitoDot).toBeDefined();
    expect(cafecitoDot).toHaveAttribute("aria-pressed", "true");

    const otherDot = dots.find((el) =>
      el.getAttribute("aria-label")?.includes("Chinola, Aperitivos"),
    );
    expect(otherDot).toBeDefined();
    expect(otherDot).toHaveAttribute("aria-pressed", "false");

    fireEvent.keyDown(otherDot!, { key: "Enter" });
    expect(onSelectDrink).toHaveBeenCalledWith(2);
  });

  it("makes all 15 mobile SVG dots and legend buttons keyboard-operable with aria-pressed", () => {
    mockIsMobile = true;
    const onSelectDrink = vi.fn();
    const { container } = render(
      <FlavorScatter onSelectDrink={onSelectDrink} selectedId={2} />,
    );

    expect(container.querySelector('[role="img"]')).toBeNull();
    const svgGroup = container.querySelector('svg[role="group"]');
    expect(svgGroup).not.toBeNull();

    const svgDots = within(svgGroup as unknown as HTMLElement).getAllByRole("button");
    expect(svgDots).toHaveLength(15);
    expect(svgDots[1]).toHaveAttribute("aria-pressed", "true");
    expect(svgDots[1]).toHaveAttribute("tabindex", "0");
    expect(svgDots[1].getAttribute("aria-label")).toContain("Aperitivos");

    fireEvent.keyDown(svgDots[0], { key: " " });
    expect(onSelectDrink).toHaveBeenCalledWith(1);

    // 15 legend buttons below the plot
    const legendButtons = container.querySelectorAll("button");
    expect(legendButtons).toHaveLength(15);
    expect(legendButtons[1]).toHaveAttribute("aria-pressed", "true");
    expect(legendButtons[1].getAttribute("aria-label")).toContain("Aperitivos");
  });
});

describe("SpiritBars accessibility and non-color encoding", () => {
  it("renders figure + svg role=group, 10 patterns, arc callouts, and aria-pressed on arcs and legend buttons", () => {
    const onHighlight = vi.fn();
    const { container } = render(
      <SpiritBars highlightSpirit="rum" onHighlight={onHighlight} />,
    );

    expect(container.querySelector('[role="img"]')).toBeNull();
    expect(container.querySelector("figure")).not.toBeNull();
    const svgGroup = container.querySelector('svg[role="group"]');
    expect(svgGroup).not.toBeNull();
    expect(svgGroup?.getAttribute("aria-labelledby")).toBeTruthy();

    // 10 distinct SVG patterns in <defs>
    const patterns = svgGroup?.querySelectorAll("defs pattern");
    expect(patterns?.length).toBe(10);

    // 10 interactive arc controls with aria-pressed
    const arcButtons = within(svgGroup as unknown as HTMLElement).getAllByRole("button");
    expect(arcButtons).toHaveLength(10);
    const rumArc = arcButtons.find((el) =>
      el.getAttribute("aria-label")?.startsWith("Rum:"),
    );
    expect(rumArc).toHaveAttribute("aria-pressed", "true");

    // 10 legend buttons with aria-pressed and patterned SVG swatches
    const legendButtons = container.querySelectorAll("button");
    expect(legendButtons).toHaveLength(10);
    expect(legendButtons[0]).toHaveAttribute("aria-pressed", "true");
    expect(legendButtons[0].querySelector("svg rect")?.getAttribute("fill")).toMatch(
      /^url\(#/,
    );

    fireEvent.keyDown(arcButtons[1], { key: "Enter" });
    expect(onHighlight).toHaveBeenCalled();
  });
});
