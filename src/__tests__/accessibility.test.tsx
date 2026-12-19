import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { CategoryTabs, MENU_PANEL_ID, getCategoryTabId, type MenuFilter } from "@/components/ui/CategoryTabs";
import { MenuSection } from "@/components/sections/MenuSection";
import { TechniqueSection } from "@/components/sections/TechniqueSection";
import { FlavorMapSection } from "@/components/sections/FlavorMapSection";
import { SpiritSection } from "@/components/sections/SpiritSection";
import { RegionalSection } from "@/components/sections/RegionalSection";
import { DrinkNavigationProvider } from "@/hooks/useDrinkNavigation";

function stubBrowserAPIs(isMobile = false) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: query.includes("max-width") ? isMobile : query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
  vi.stubGlobal("IntersectionObserver", class {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
    takeRecords = vi.fn(() => []);
  });
}

const renderWithNav = (ui: ReactElement) =>
  render(<DrinkNavigationProvider>{ui}</DrinkNavigationProvider>);

const ControlledCategoryTabs = () => {
  const [active, setActive] = useState<MenuFilter>("all");
  return <CategoryTabs active={active} onChange={setActive} />;
};

describe("Accessibility semantics, keyboard navigation, and live regions", () => {
  beforeEach(() => {
    stubBrowserAPIs();
    window.history.replaceState(null, "", "/");
  });

  it("CategoryTabs renders tablist/tab roles, roving tabIndex, lang='es', and non-color active indicator", () => {
    render(<ControlledCategoryTabs />);
    expect(screen.getByRole("tablist", { name: "Drink categories" })).toBeInTheDocument();

    const tabs = screen.getAllByRole("tab");
    const expected: [MenuFilter, string][] = [
      ["all", "All"],
      ["aperitivos", "Aperitivos"],
      ["caracter", "Carácter"],
      ["fuertes", "Fuertes"],
      ["refrescantes", "Refrescantes"],
    ];
    expect(tabs).toHaveLength(expected.length);

    tabs.forEach((tab, i) => {
      const [id, label] = expected[i];
      const active = i === 0;
      expect(tab).toHaveAttribute("type", "button");
      expect(tab).toHaveAttribute("id", getCategoryTabId(id));
      expect(tab).toHaveAttribute("aria-controls", MENU_PANEL_ID);
      expect(tab).toHaveAttribute("aria-selected", String(active));
      expect(tab).toHaveAttribute("tabIndex", active ? "0" : "-1");

      const span = tab.querySelector("span");
      expect(span).toHaveTextContent(label);
      if (id === "all") {
        expect(span).not.toHaveAttribute("lang");
      } else {
        expect(span).toHaveAttribute("lang", "es");
      }
      expect(tab.className.includes("font-semibold")).toBe(active);
      expect(span?.className.includes("underline")).toBe(active);
    });
  });

  it("CategoryTabs supports ArrowRight, ArrowLeft (with wrap), Home, and End with focus management", () => {
    render(<ControlledCategoryTabs />);
    const tabs = screen.getAllByRole("tab");
    tabs[0].focus();
    expect(tabs[0]).toHaveFocus();

    const steps: [number, string, number][] = [
      [0, "ArrowRight", 1],
      [1, "End", 4],
      [4, "ArrowRight", 0],
      [0, "ArrowLeft", 4],
      [4, "Home", 0],
    ];
    for (const [from, key, to] of steps) {
      fireEvent.keyDown(tabs[from], { key });
      expect(tabs[to]).toHaveAttribute("aria-selected", "true");
      expect(tabs[to]).toHaveAttribute("tabIndex", "0");
      expect(tabs[from]).toHaveAttribute("tabIndex", "-1");
      expect(tabs[to]).toHaveFocus();
    }
  });

  it("MenuSection links the drink grid tabpanel to the active category tab", () => {
    renderWithNav(<MenuSection />);
    const tabpanel = screen.getByRole("tabpanel");
    expect(tabpanel).toHaveAttribute("id", MENU_PANEL_ID);
    expect(tabpanel).toHaveAttribute("tabIndex", "0");
    expect(tabpanel).toHaveAttribute("aria-labelledby", getCategoryTabId("all"));

    const fuertesTab = screen.getByRole("tab", { name: "Fuertes" });
    fireEvent.click(fuertesTab);
    expect(tabpanel).toHaveAttribute("aria-labelledby", getCategoryTabId("fuertes"));
    expect(fuertesTab).toHaveAttribute("aria-selected", "true");
  });

  it("TechniqueSection links accordion triggers to collapsible region panels", () => {
    renderWithNav(<TechniqueSection />);
    const trigger = screen.getByRole("button", { name: /Milk Clarification/i });
    expect(trigger).toHaveAttribute("type", "button");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    const triggerId = trigger.getAttribute("id");
    const panelId = trigger.getAttribute("aria-controls");
    expect(triggerId).toBeTruthy();
    expect(panelId).toBeTruthy();
    expect(screen.queryByRole("region", { name: /Milk Clarification/i })).not.toBeInTheDocument();

    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const region = screen.getByRole("region", { name: /Milk Clarification/i });
    expect(region).toHaveAttribute("id", panelId);
    expect(region).toHaveAttribute("aria-labelledby", triggerId);
  });

  it.each([false, true])("FlavorMapSection wraps detail panel in a polite live region (isMobile=%s)", (isMobile) => {
    stubBrowserAPIs(isMobile);
    const { container } = renderWithNav(<FlavorMapSection />);
    const liveRegions = container.querySelectorAll('[aria-live="polite"][aria-atomic="true"]');
    expect(liveRegions).toHaveLength(1);
    expect(liveRegions[0]).toHaveTextContent(/Click a dot to explore its flavor profile/i);
  });

  it("SpiritSection wraps dynamic details in a polite live region excluding static narrative", () => {
    const { container } = renderWithNav(<SpiritSection />);
    const liveRegions = container.querySelectorAll('[aria-live="polite"][aria-atomic="true"]');
    expect(liveRegions).toHaveLength(1);
    expect(liveRegions[0]).toHaveTextContent(/Click a spirit arc to see which drinks use it/i);
    expect(liveRegions[0]).not.toHaveTextContent(/Rum Anchors the Menu/i);
  });

  it("RegionalSection adds polite live regions on mutually hidden desktop and mobile wrappers", () => {
    const { container } = renderWithNav(<RegionalSection />);
    const liveRegions = container.querySelectorAll('[aria-live="polite"][aria-atomic="true"]');
    expect(liveRegions).toHaveLength(2);
    expect(liveRegions[0].parentElement?.className).toContain("hidden");
    expect(liveRegions[0].parentElement?.className).toContain("md:grid");
    expect(liveRegions[1].className).toContain("md:hidden");
  });
});
