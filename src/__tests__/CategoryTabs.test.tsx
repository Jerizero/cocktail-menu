import { useState } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import {
  CategoryTabs,
  MENU_PANEL_ID,
  getCategoryTabId,
  type MenuFilter,
} from "@/components/ui/CategoryTabs";
import type { Category } from "@/data/types";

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
});

function ControlledTabs({ initial = "all" }: { initial?: MenuFilter }) {
  const [active, setActive] = useState<MenuFilter>(initial);
  return (
    <div>
      <CategoryTabs active={active} onChange={setActive} />
      <div
        id={MENU_PANEL_ID}
        role="tabpanel"
        aria-labelledby={getCategoryTabId(active)}
      >
        Active: {active}
      </div>
    </div>
  );
}

describe("CategoryTabs", () => {
  it("exposes WAI-ARIA tablist, tab roles, aria-selected, aria-controls, ids, type=button, and roving tabIndex", () => {
    render(<CategoryTabs active="all" onChange={vi.fn()} />);

    const tablist = screen.getByRole("tablist", { name: "Drink categories" });
    expect(tablist).toBeInTheDocument();

    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(5);

    const expected: { id: MenuFilter; label: string }[] = [
      { id: "all", label: "All" },
      { id: "aperitivos", label: "Aperitivos" },
      { id: "caracter", label: "Carácter" },
      { id: "fuertes", label: "Fuertes" },
      { id: "refrescantes", label: "Refrescantes" },
    ];

    tabs.forEach((tab, index) => {
      const { id, label } = expected[index];
      expect(tab).toHaveTextContent(label);
      expect(tab).toHaveAttribute("type", "button");
      expect(tab).toHaveAttribute("id", getCategoryTabId(id));
      expect(tab).toHaveAttribute("aria-controls", MENU_PANEL_ID);
      expect(tab).toHaveAttribute("aria-selected", index === 0 ? "true" : "false");
      expect(tab).toHaveAttribute("tabindex", index === 0 ? "0" : "-1");
    });
  });

  it("switches active tab and updates tabpanel aria-labelledby on click", () => {
    render(<ControlledTabs />);

    const fuertesTab = screen.getByRole("tab", { name: "Fuertes" });
    fireEvent.click(fuertesTab);

    expect(fuertesTab).toHaveAttribute("aria-selected", "true");
    expect(fuertesTab).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("tab", { name: "Aperitivos" })).toHaveAttribute(
      "tabindex",
      "-1",
    );

    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("aria-labelledby", getCategoryTabId("fuertes"));
  });

  it("navigates with ArrowRight and wraps from last tab to first tab while moving focus", () => {
    render(<ControlledTabs initial="all" />);

    const tabs = screen.getAllByRole("tab");
    tabs[0].focus();
    expect(tabs[0]).toHaveFocus();

    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(tabs[1]).toHaveFocus();
    expect(tabs[1]).toHaveAttribute("aria-selected", "true");
    expect(tabs[1]).toHaveAttribute("tabindex", "0");

    fireEvent.keyDown(tabs[1], { key: "ArrowRight" });
    expect(tabs[2]).toHaveFocus();
    expect(tabs[2]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(tabs[2], { key: "ArrowRight" });
    expect(tabs[3]).toHaveFocus();
    expect(tabs[3]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(tabs[3], { key: "ArrowRight" });
    expect(tabs[4]).toHaveFocus();

    // Wrap around from last tab to first tab
    fireEvent.keyDown(tabs[4], { key: "ArrowRight" });
    expect(tabs[0]).toHaveFocus();
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });

  it("navigates with ArrowLeft and wraps from first tab to last tab while moving focus", () => {
    render(<ControlledTabs initial="all" />);

    const tabs = screen.getAllByRole("tab");
    tabs[0].focus();

    fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
    expect(tabs[4]).toHaveFocus();
    expect(tabs[4]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(tabs[4], { key: "ArrowLeft" });
    expect(tabs[3]).toHaveFocus();
    expect(tabs[3]).toHaveAttribute("aria-selected", "true");
  });

  it("navigates to first and last tabs with Home and End keys", () => {
    render(<ControlledTabs initial="caracter" />);

    const tabs = screen.getAllByRole("tab");
    tabs[2].focus();

    fireEvent.keyDown(tabs[2], { key: "End" });
    expect(tabs[4]).toHaveFocus();
    expect(tabs[4]).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(tabs[4], { key: "Home" });
    expect(tabs[0]).toHaveFocus();
    expect(tabs[0]).toHaveAttribute("aria-selected", "true");
  });

  it("ignores unrelated keys without changing active tab", () => {
    const onChange = vi.fn();
    render(<CategoryTabs active="aperitivos" onChange={onChange} />);

    const firstTab = screen.getByRole("tab", { name: "Aperitivos" });
    fireEvent.keyDown(firstTab, { key: "ArrowDown" });
    fireEvent.keyDown(firstTab, { key: "Escape" });

    expect(onChange).not.toHaveBeenCalled();
  });

  it("uses a 2-column grid on mobile and horizontal flex layout on md+ without horizontal overflow", () => {
    render(<CategoryTabs active="aperitivos" onChange={vi.fn()} />);

    const tablist = screen.getByRole("tablist", { name: "Drink categories" });
    expect(tablist).toHaveClass("grid", "grid-cols-2", "md:flex", "md:w-fit");
    expect(tablist).not.toHaveClass("overflow-x-auto");
  });
});
