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
  it("renders a semantic HTML table with concise th accessible names, row aria-describedby, and no role=img on desktop", () => {
    const onSelectDrink = vi.fn();
    const onSelectDimension = vi.fn();
    const { container } = render(
      <DimensionalHeatmap
        activeDimension={2}
        onSelectDrink={onSelectDrink}
        onSelectDimension={onSelectDimension}
      />
    );

    expect(container.querySelector('[role="img"]')).toBeNull();
    const group = container.querySelector('[role="group"]');
    expect(group).not.toBeNull();
    expect(group).not.toHaveAttribute("aria-label");
    const table = screen.getByRole("table", {
      name: /Heatmap of dimensional scores for 15 cocktails/i,
    });
    expect(table.querySelector("caption")).not.toBeNull();

    const colHeaders = table.querySelectorAll('th[scope="col"]');
    expect(colHeaders).toHaveLength(9);
    // Column header keeps dimension name ("Sweet"), while its button keeps the highlight action
    expect(colHeaders[3]).toHaveAccessibleName("Sweet");
    const sweetColButton = within(colHeaders[3] as HTMLElement).getByRole("button", {
      name: "Highlight Sweet dimension",
    });
    expect(sweetColButton).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(sweetColButton);
    expect(onSelectDimension).toHaveBeenCalledWith(null);

    const rowHeaders = table.querySelectorAll('th[scope="row"]');
    expect(rowHeaders).toHaveLength(15);
    // Row header keeps short drink name, while its button exposes scores via aria-describedby
    expect(rowHeaders[0]).toHaveAccessibleName("Sueño");
    const firstRowButton = within(rowHeaders[0] as HTMLElement).getByRole("button", {
      name: "Sueño",
    });
    expect(firstRowButton).toHaveAccessibleDescription(
      /^Boozy \d+, Refreshing \d+, Sweet \d+, Dry \d+, Bitter \d+, Tart \d+, Weight \d+, Complexity \d+$/
    );
    expect(firstRowButton.className).not.toContain("transition-colors");

    fireEvent.click(firstRowButton);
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
