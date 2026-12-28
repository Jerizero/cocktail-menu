import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { FlavorScatter } from "@/components/charts/FlavorScatter";

let mockIsMobile = false;
let mockReducedMotion = true;

vi.mock("@/hooks/useIsMobile", () => ({ useIsMobile: () => mockIsMobile }));
vi.mock("@/hooks/useReducedMotion", () => ({ useReducedMotion: () => mockReducedMotion }));

class MockIntersectionObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

beforeEach(() => {
  mockIsMobile = false;
  mockReducedMotion = true;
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

    const highestComplexityCallout = screen.getByText(/Highest complexity:\s*\d+\/10/);
    const lightestCallout = screen.getByText("Lightest & most refreshing");
    for (const callout of [highestComplexityCallout, lightestCallout]) {
      expect(callout.closest('[aria-hidden="true"]')).toBeNull();
      expect(callout.parentElement?.querySelector("line")).toHaveAttribute("aria-hidden", "true");
      expect(callout.parentElement?.querySelector("circle")).toHaveAttribute("aria-hidden", "true");
    }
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

  it("anchors desktop and mobile motion.g scale transforms to fill-box center when reduced motion is off", () => {
    mockReducedMotion = false;

    const { container: desktopContainer } = render(
      <FlavorScatter onSelectDrink={vi.fn()} selectedId={7} />,
    );
    const selectedDesktopDot = within(
      desktopContainer.querySelector('svg[role="group"]') as unknown as HTMLElement,
    )
      .getAllByRole("button")
      .find((el) => el.getAttribute("aria-pressed") === "true");
    expect(selectedDesktopDot).toBeDefined();

    // Selected desktop dot has both the pulsing selection ring motion.g and the marker motion.g
    const desktopMotionGroups = selectedDesktopDot!.querySelectorAll(":scope > g");
    expect(desktopMotionGroups).toHaveLength(2);
    for (const group of desktopMotionGroups) {
      const styleAttr = group.getAttribute("style") ?? "";
      expect(styleAttr).toContain("transform-box: fill-box");
      expect(styleAttr).toMatch(/transform-origin:\s*(center|50% 50%)/);
    }

    mockIsMobile = true;
    const { container: mobileContainer } = render(
      <FlavorScatter onSelectDrink={vi.fn()} selectedId={2} />,
    );
    const mobileDots = within(
      mobileContainer.querySelector('svg[role="group"]') as unknown as HTMLElement,
    ).getAllByRole("button");
    const mobileMotionGroups = mobileDots[0].querySelectorAll(":scope > g");
    expect(mobileMotionGroups).toHaveLength(1);
    const mobileStyleAttr = mobileMotionGroups[0].getAttribute("style") ?? "";
    expect(mobileStyleAttr).toContain("transform-box: fill-box");
    expect(mobileStyleAttr).toMatch(/transform-origin:\s*(center|50% 50%)/);
  });
});
