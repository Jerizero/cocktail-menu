import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, fireEvent, within } from "@testing-library/react";
import { SpiritBars } from "@/components/charts/SpiritBars";

vi.mock("@/hooks/useReducedMotion", () => ({ useReducedMotion: () => true }));

class MockIntersectionObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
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

    expect(svgGroup?.querySelectorAll("defs pattern").length).toBe(10);

    const arcButtons = within(svgGroup as unknown as HTMLElement).getAllByRole("button");
    expect(arcButtons).toHaveLength(10);
    const rumArc = arcButtons.find((el) =>
      el.getAttribute("aria-label")?.startsWith("Rum:"),
    );
    expect(rumArc).toHaveAttribute("aria-pressed", "true");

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
