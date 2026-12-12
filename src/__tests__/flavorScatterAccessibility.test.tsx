import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { FlavorScatter } from "@/components/charts/FlavorScatter";

let mockIsMobile = false;

vi.mock("@/hooks/useIsMobile", () => ({ useIsMobile: () => mockIsMobile }));
vi.mock("@/hooks/useReducedMotion", () => ({ useReducedMotion: () => true }));

class MockIntersectionObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

beforeEach(() => {
  mockIsMobile = false;
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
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

    expect(screen.getByText("Aperitivos")).toBeInTheDocument();
    expect(screen.getByText("Carácter")).toBeInTheDocument();
    expect(screen.getByText("Fuertes")).toBeInTheDocument();
    expect(screen.getByText("Refrescantes")).toBeInTheDocument();

    expect(svgGroup?.querySelector('[data-shape="circle"]')).not.toBeNull();
    expect(svgGroup?.querySelector('[data-shape="diamond"]')).not.toBeNull();
    expect(svgGroup?.querySelector('[data-shape="rounded-square"]')).not.toBeNull();
    expect(svgGroup?.querySelector('[data-shape="triangle"]')).not.toBeNull();

    const dots = within(svgGroup as unknown as HTMLElement).getAllByRole("button");
    expect(dots).toHaveLength(15);

    const cafecitoDot = dots.find((el) =>
      el.getAttribute("aria-label")?.includes("Cafecito: Carácter"),
    );
    expect(cafecitoDot).toBeDefined();
    expect(cafecitoDot).toHaveAttribute("aria-pressed", "true");

    const otherDot = dots.find((el) =>
      el.getAttribute("aria-label")?.includes("Chinola: Aperitivos"),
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

    const legendButtons = container.querySelectorAll("button");
    expect(legendButtons).toHaveLength(15);
    expect(legendButtons[1]).toHaveAttribute("aria-pressed", "true");
    expect(legendButtons[1].getAttribute("aria-label")).toContain("Aperitivos");
  });
});
