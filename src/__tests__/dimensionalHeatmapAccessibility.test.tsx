import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { DimensionalHeatmap } from "@/components/charts/DimensionalHeatmap";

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

describe("DimensionalHeatmap accessibility", () => {
  it("renders a semantic HTML table with caption, col/row headers, composite aria-labels, and no role=img on desktop", () => {
    const onSelectDrink = vi.fn();
    const { container } = render(<DimensionalHeatmap onSelectDrink={onSelectDrink} />);

    expect(container.querySelector('[role="img"]')).toBeNull();
    const table = screen.getByRole("table");
    expect(table.querySelector("caption")).not.toBeNull();
    expect(table.querySelectorAll('th[scope="col"]').length).toBe(9);
    expect(table.querySelectorAll('th[scope="row"]').length).toBe(15);

    const rowButtons = within(table).getAllByRole("button");
    expect(rowButtons).toHaveLength(15);
    expect(rowButtons[0].getAttribute("aria-label")).toMatch(
      /^Sueno: Boozy \d+, Refreshing \d+, Sweet \d+, Dry \d+, Bitter \d+, Tart \d+, Weight \d+, Complexity \d+$/
    );
    expect(rowButtons[0].className).not.toContain("transition-colors");

    fireEvent.click(rowButtons[0]);
    expect(onSelectDrink).toHaveBeenCalledWith(1);
  });

  it("omits interactive row buttons when onSelectDrink is not provided on desktop", () => {
    const { container } = render(<DimensionalHeatmap />);
    expect(container.querySelectorAll("button")).toHaveLength(0);
    expect(container.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
  });

  it("renders a semantic list without redundant role=list, composite aria-labels, and reduced-motion gating on mobile", () => {
    mockIsMobile = true;
    const onSelectDrink = vi.fn();
    const { container, rerender } = render(<DimensionalHeatmap onSelectDrink={onSelectDrink} />);

    expect(container.querySelector('[role="img"]')).toBeNull();
    const list = screen.getByRole("list");
    expect(list.getAttribute("role")).toBeNull();
    expect(within(list).getAllByRole("listitem")).toHaveLength(15);
    const buttons = within(list).getAllByRole("button");
    expect(buttons).toHaveLength(15);
    expect(buttons[0].getAttribute("aria-label")).toMatch(
      /^Sueno: Boozy \d+, Refreshing \d+, Sweet \d+, Dry \d+, Bitter \d+, Tart \d+, Weight \d+, Complexity \d+$/
    );
    expect(buttons[0].className).not.toContain("transition-colors");

    fireEvent.click(buttons[1]);
    expect(onSelectDrink).toHaveBeenCalledWith(2);

    mockReducedMotion = false;
    rerender(<DimensionalHeatmap onSelectDrink={onSelectDrink} />);
    expect(within(screen.getByRole("list")).getAllByRole("button")[0].className).toContain(
      "transition-colors"
    );

    rerender(<DimensionalHeatmap />);
    expect(container.querySelectorAll("button")).toHaveLength(0);
  });
});
