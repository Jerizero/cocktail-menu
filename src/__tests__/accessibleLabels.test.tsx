import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { DrinkCard } from "@/components/ui/DrinkCard";
import { DimensionalHeatmap } from "@/components/charts/DimensionalHeatmap";
import { drinks } from "@/data/drinks";
import { DIMENSIONS, getShortName } from "@/lib/chart-data";

beforeEach(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  class MockIntersectionObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
  }

  Object.defineProperty(window, "IntersectionObserver", {
    writable: true,
    value: MockIntersectionObserver,
  });
});

describe("DrinkCard accessible labels", () => {
  it("renders h3 wrapping a native button named by drink.name with subtitle aria-describedby", () => {
    const drink = drinks[0];
    const onClick = vi.fn();

    render(<DrinkCard drink={drink} index={0} onClick={onClick} />);

    const article = screen.getByRole("article");
    expect(article).not.toHaveAttribute("aria-label");
    expect(article.tabIndex).toBe(-1);

    const heading = within(article).getByRole("heading", {
      level: 3,
      name: drink.name,
    });
    const button = within(heading).getByRole("button", { name: drink.name });

    expect(button).toHaveAttribute("type", "button");
    expect(button).not.toHaveAttribute("aria-label");
    expect(button).toHaveAccessibleName(drink.name);
    expect(button).toHaveAccessibleDescription(drink.subtitle);

    const subtitleId = button.getAttribute("aria-describedby");
    expect(subtitleId).toBeTruthy();
    const subtitleEl = document.getElementById(subtitleId!);
    expect(subtitleEl).not.toBeNull();
    expect(subtitleEl?.tagName).toBe("P");
    expect(subtitleEl?.textContent).toBe(drink.subtitle);

    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("generates unique aria-describedby IDs across multiple DrinkCard instances", () => {
    render(
      <>
        <DrinkCard drink={drinks[0]} index={0} onClick={vi.fn()} />
        <DrinkCard drink={drinks[1]} index={1} onClick={vi.fn()} />
      </>
    );

    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(2);

    const firstId = buttons[0].getAttribute("aria-describedby");
    const secondId = buttons[1].getAttribute("aria-describedby");
    expect(firstId).toBeTruthy();
    expect(secondId).toBeTruthy();
    expect(firstId).not.toBe(secondId);
  });
});

describe("DesktopHeatmap accessible labels", () => {
  it("exposes short drink names as accessible names and full dimension scores in SVG desc", () => {
    const onSelectDrink = vi.fn();

    render(<DimensionalHeatmap onSelectDrink={onSelectDrink} />);

    const rowButtons = screen.getAllByRole("button");
    expect(rowButtons).toHaveLength(drinks.length);

    drinks.forEach((drink, idx) => {
      const row = rowButtons[idx];
      const expectedName = getShortName(drink);
      const expectedDesc = DIMENSIONS.map(
        (d) => `${d.label} ${drink.dimensions[d.key]}`
      ).join(", ");

      expect(row.tagName.toLowerCase()).toBe("g");
      expect(row).not.toHaveAttribute("aria-label");
      expect(row).toHaveAccessibleName(expectedName);
      expect(row).toHaveAccessibleDescription(expectedDesc);

      const descId = row.getAttribute("aria-describedby");
      expect(descId).toBeTruthy();
      const descEl = row.querySelector("desc");
      expect(descEl).not.toBeNull();
      expect(descEl?.getAttribute("id")).toBe(descId);
      expect(descEl?.textContent).toBe(expectedDesc);

      const hiddenCells = row.querySelectorAll('text[aria-hidden="true"]');
      expect(hiddenCells).toHaveLength(DIMENSIONS.length);
    });

    // Click and keyboard activation
    fireEvent.click(rowButtons[0]);
    expect(onSelectDrink).toHaveBeenNthCalledWith(1, drinks[0].id);

    fireEvent.keyDown(rowButtons[1], { key: "Enter" });
    expect(onSelectDrink).toHaveBeenNthCalledWith(2, drinks[1].id);

    fireEvent.keyDown(rowButtons[2], { key: " " });
    expect(onSelectDrink).toHaveBeenNthCalledWith(3, drinks[2].id);
  });

  it("generates unique desc IDs when multiple heatmaps are mounted", () => {
    render(
      <>
        <DimensionalHeatmap onSelectDrink={vi.fn()} />
        <DimensionalHeatmap onSelectDrink={vi.fn()} />
      </>
    );

    const rowButtons = screen.getAllByRole("button");
    expect(rowButtons).toHaveLength(drinks.length * 2);

    const descIds = rowButtons.map((row) => row.getAttribute("aria-describedby"));
    expect(new Set(descIds).size).toBe(descIds.length);
  });
});
