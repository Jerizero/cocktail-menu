import { useState } from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { CategoryTabs, getCategoryTabId } from "@/components/ui/CategoryTabs";
import type { Category } from "@/data/types";

afterEach(() => {
  cleanup();
});

const StatefulTabs = ({
  initial = "aperitivos",
  onChangeSpy,
}: {
  initial?: Category;
  onChangeSpy?: (cat: Category) => void;
}) => {
  const [active, setActive] = useState<Category>(initial);
  return (
    <CategoryTabs
      active={active}
      onChange={(cat) => {
        setActive(cat);
        onChangeSpy?.(cat);
      }}
    />
  );
};

describe("CategoryTabs", () => {
  it("renders a tablist with accessible tab attributes", () => {
    render(<CategoryTabs active="aperitivos" onChange={vi.fn()} />);

    const tablist = screen.getByRole("tablist", { name: "Drink categories" });
    expect(tablist).toBeInTheDocument();

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(4);
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Aperitivos",
      "Carácter",
      "Fuertes",
      "Refrescantes",
    ]);

    expect(tabs[0]).toHaveAttribute("id", getCategoryTabId("aperitivos"));
    expect(tabs[0]).toHaveAttribute("type", "button");
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
    expect(tabs[0]).toHaveAttribute("tabindex", "0");

    for (const tab of tabs.slice(1)) {
      expect(tab).toHaveAttribute("type", "button");
      expect(tab).toHaveAttribute("aria-selected", "false");
      expect(tab).toHaveAttribute("tabindex", "-1");
    }
  });

  it("calls onChange when a tab is clicked", () => {
    const onChange = vi.fn();
    render(<CategoryTabs active="aperitivos" onChange={onChange} />);

    fireEvent.click(screen.getByRole("tab", { name: "Refrescantes" }));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("refrescantes");
  });

  it("supports ArrowRight and ArrowLeft keyboard navigation with wrap-around", () => {
    const onChangeSpy = vi.fn();
    render(<StatefulTabs initial="aperitivos" onChangeSpy={onChangeSpy} />);

    const tabs = screen.getAllByRole("tab");
    tabs[0].focus();

    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(onChangeSpy).toHaveBeenLastCalledWith("caracter");
    expect(document.activeElement).toBe(tabs[1]);
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");

    // Wrap backwards from first to last
    fireEvent.keyDown(tabs[1], { key: "ArrowLeft" });
    expect(onChangeSpy).toHaveBeenLastCalledWith("aperitivos");
    expect(document.activeElement).toBe(tabs[0]);

    fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
    expect(onChangeSpy).toHaveBeenLastCalledWith("refrescantes");
    expect(document.activeElement).toBe(tabs[3]);
    expect(tabs[3]).toHaveAttribute("aria-selected", "true");

    // Wrap forwards from last to first
    fireEvent.keyDown(tabs[3], { key: "ArrowRight" });
    expect(onChangeSpy).toHaveBeenLastCalledWith("aperitivos");
    expect(document.activeElement).toBe(tabs[0]);
  });

  it("supports Home and End keyboard navigation", () => {
    const onChangeSpy = vi.fn();
    render(<StatefulTabs initial="caracter" onChangeSpy={onChangeSpy} />);

    const tabs = screen.getAllByRole("tab");
    tabs[1].focus();

    fireEvent.keyDown(tabs[1], { key: "End" });
    expect(onChangeSpy).toHaveBeenLastCalledWith("refrescantes");
    expect(document.activeElement).toBe(tabs[3]);
    expect(tabs[3]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(tabs[3], { key: "Home" });
    expect(onChangeSpy).toHaveBeenLastCalledWith("aperitivos");
    expect(document.activeElement).toBe(tabs[0]);
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });
});
