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

    const donutPatterns = Array.from(svgGroup?.querySelectorAll("defs pattern") ?? []);
    expect(donutPatterns).toHaveLength(10);
    const seenPatternIds = new Set<string>();
    for (const pattern of donutPatterns) {
      const id = pattern.getAttribute("id") ?? "";
      expect(id).toMatch(/^[a-zA-Z][a-zA-Z0-9_-]*$/);
      expect(id).not.toContain(":");
      seenPatternIds.add(id);
    }

    const arcButtons = within(svgGroup as unknown as HTMLElement).getAllByRole("button");
    expect(arcButtons).toHaveLength(10);
    const rumArc = arcButtons.find((el) =>
      el.getAttribute("aria-label")?.startsWith("Rum:"),
    );
    expect(rumArc).toHaveAttribute("aria-pressed", "true");

    const legendButtons = Array.from(container.querySelectorAll("button"));
    expect(legendButtons).toHaveLength(10);
    const rumLegendButton = legendButtons.find((btn) =>
      /^Rum\s*\d+$/.test(btn.textContent?.trim() ?? ""),
    );
    expect(rumLegendButton).toHaveAttribute("aria-pressed", "true");
    for (const btn of legendButtons) {
      if (btn !== rumLegendButton) {
        expect(btn).toHaveAttribute("aria-pressed", "false");
      }
      const swatchSvg = btn.querySelector("svg");
      const localPattern = swatchSvg?.querySelector("defs pattern");
      const localId = localPattern?.getAttribute("id") ?? "";
      expect(localId).toMatch(/^[a-zA-Z][a-zA-Z0-9_-]*$/);
      expect(localId).not.toContain(":");
      expect(seenPatternIds.has(localId)).toBe(false);
      seenPatternIds.add(localId);
      expect(swatchSvg?.querySelector(":scope > rect")?.getAttribute("fill")).toBe(
        `url(#${localId})`,
      );
    }

    fireEvent.keyDown(arcButtons[1], { key: "Enter" });
    expect(onHighlight).toHaveBeenCalled();
  });
});
