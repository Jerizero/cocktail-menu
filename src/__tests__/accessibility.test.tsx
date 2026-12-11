import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import { CategoryTabs } from "@/components/ui/CategoryTabs";
import { MenuSection } from "@/components/sections/MenuSection";
import { TechniqueSection } from "@/components/sections/TechniqueSection";
import { FlavorMapSection } from "@/components/sections/FlavorMapSection";
import { SpiritSection } from "@/components/sections/SpiritSection";
import { RegionalSection } from "@/components/sections/RegionalSection";
import { DrinkNavigationProvider } from "@/hooks/useDrinkNavigation";
import type { Category } from "@/data/types";

function stubBrowserAPIs({ isMobile = false }: { isMobile?: boolean } = {}) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches:
        query.includes("max-width")
          ? isMobile
          : query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  class MockIntersectionObserver implements IntersectionObserver {
    readonly root: Element | Document | null = null;
    readonly rootMargin: string = "";
    readonly thresholds: ReadonlyArray<number> = [];
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
    takeRecords = vi.fn(() => []);
  }

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
}

const ControlledCategoryTabs = ({ initial = "aperitivos" }: { initial?: Category }) => {
  const [active, setActive] = useState<Category>(initial);
  return <CategoryTabs active={active} onChange={setActive} />;
};

describe("Accessibility semantics, keyboard navigation, and live regions", () => {
  beforeEach(() => {
    stubBrowserAPIs();
    window.history.replaceState(null, "", "/");
  });

  describe("CategoryTabs", () => {
    it("renders tablist and tab roles, roving tabIndex, lang='es', and non-color active indicator", () => {
      render(<ControlledCategoryTabs />);

      const tablist = screen.getByRole("tablist", { name: "Cocktail categories" });
      expect(tablist).toBeInTheDocument();

      const tabs = screen.getAllByRole("tab");
      expect(tabs).toHaveLength(4);

      const expected = [
        { id: "tab-aperitivos", label: "Aperitivos" },
        { id: "tab-caracter", label: "Carácter" },
        { id: "tab-fuertes", label: "Fuertes" },
        { id: "tab-refrescantes", label: "Refrescantes" },
      ];

      tabs.forEach((tab, index) => {
        const isFirst = index === 0;
        expect(tab).toHaveAttribute("type", "button");
        expect(tab).toHaveAttribute("id", expected[index].id);
        expect(tab).toHaveAttribute("aria-controls", "menu-tabpanel");
        expect(tab).toHaveAttribute("aria-selected", String(isFirst));
        expect(tab).toHaveAttribute("tabIndex", isFirst ? "0" : "-1");

        const labelSpan = tab.querySelector("span[lang='es']");
        expect(labelSpan).not.toBeNull();
        expect(labelSpan).toHaveTextContent(expected[index].label);

        if (isFirst) {
          expect(tab.className).toContain("font-semibold");
          expect(labelSpan?.className).toContain("underline");
        } else {
          expect(tab.className).not.toContain("font-semibold");
          expect(labelSpan?.className).not.toContain("underline");
        }
      });
    });

    it("supports ArrowRight, ArrowLeft (with wrap), Home, and End keyboard navigation with focus management", () => {
      render(<ControlledCategoryTabs />);

      const tabs = screen.getAllByRole("tab");
      tabs[0].focus();
      expect(tabs[0]).toHaveFocus();

      // ArrowRight: 0 -> 1
      fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
      expect(tabs[1]).toHaveAttribute("aria-selected", "true");
      expect(tabs[1]).toHaveAttribute("tabIndex", "0");
      expect(tabs[0]).toHaveAttribute("tabIndex", "-1");
      expect(tabs[1]).toHaveFocus();

      // End: 1 -> 3
      fireEvent.keyDown(tabs[1], { key: "End" });
      expect(tabs[3]).toHaveAttribute("aria-selected", "true");
      expect(tabs[3]).toHaveAttribute("tabIndex", "0");
      expect(tabs[3]).toHaveFocus();

      // ArrowRight wraps from last (3) -> first (0)
      fireEvent.keyDown(tabs[3], { key: "ArrowRight" });
      expect(tabs[0]).toHaveAttribute("aria-selected", "true");
      expect(tabs[0]).toHaveFocus();

      // ArrowLeft wraps from first (0) -> last (3)
      fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
      expect(tabs[3]).toHaveAttribute("aria-selected", "true");
      expect(tabs[3]).toHaveFocus();

      // Home: 3 -> 0
      fireEvent.keyDown(tabs[3], { key: "Home" });
      expect(tabs[0]).toHaveAttribute("aria-selected", "true");
      expect(tabs[0]).toHaveFocus();
    });
  });

  describe("MenuSection", () => {
    it("links the filtered drink grid tabpanel to the active category tab", () => {
      render(
        <DrinkNavigationProvider>
          <MenuSection />
        </DrinkNavigationProvider>,
      );

      const tabpanel = screen.getByRole("tabpanel");
      expect(tabpanel).toHaveAttribute("id", "menu-tabpanel");
      expect(tabpanel).toHaveAttribute("tabIndex", "0");
      expect(tabpanel).toHaveAttribute("aria-labelledby", "tab-aperitivos");

      const fuertesTab = screen.getByRole("tab", { name: "Fuertes" });
      fireEvent.click(fuertesTab);

      expect(tabpanel).toHaveAttribute("aria-labelledby", "tab-fuertes");
      expect(fuertesTab).toHaveAttribute("aria-selected", "true");
    });
  });

  describe("TechniqueSection", () => {
    it("links accordion triggers to collapsible region panels with type='button', id, aria-controls, and aria-labelledby", () => {
      render(
        <DrinkNavigationProvider>
          <TechniqueSection />
        </DrinkNavigationProvider>,
      );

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
  });

  describe("FlavorMapSection", () => {
    it("wraps the desktop detail panel in a persistent polite live region", () => {
      stubBrowserAPIs({ isMobile: false });
      const { container } = render(
        <DrinkNavigationProvider>
          <FlavorMapSection />
        </DrinkNavigationProvider>,
      );

      const liveRegions = container.querySelectorAll('[aria-live="polite"][aria-atomic="true"]');
      expect(liveRegions).toHaveLength(1);
      expect(liveRegions[0]).toHaveTextContent(/Click a dot to explore its flavor profile/i);
    });

    it("wraps the mobile detail panel in a persistent polite live region", () => {
      stubBrowserAPIs({ isMobile: true });
      const { container } = render(
        <DrinkNavigationProvider>
          <FlavorMapSection />
        </DrinkNavigationProvider>,
      );

      const liveRegions = container.querySelectorAll('[aria-live="polite"][aria-atomic="true"]');
      expect(liveRegions).toHaveLength(1);
      expect(liveRegions[0]).toHaveTextContent(/Click a dot to explore its flavor profile/i);
    });
  });

  describe("SpiritSection", () => {
    it("wraps dynamic spirit details in a persistent polite live region while excluding static narrative copy", () => {
      const { container } = render(
        <DrinkNavigationProvider>
          <SpiritSection />
        </DrinkNavigationProvider>,
      );

      const liveRegions = container.querySelectorAll('[aria-live="polite"][aria-atomic="true"]');
      expect(liveRegions).toHaveLength(1);
      expect(liveRegions[0]).toHaveTextContent(/Click a spirit arc to see which drinks use it/i);
      expect(liveRegions[0]).not.toHaveTextContent(/Rum Anchors the Menu/i);
    });
  });

  describe("RegionalSection", () => {
    it("adds persistent polite live regions on desktop and mobile wrappers that remain mutually hidden", () => {
      const { container } = render(
        <DrinkNavigationProvider>
          <RegionalSection />
        </DrinkNavigationProvider>,
      );

      const liveRegions = container.querySelectorAll('[aria-live="polite"][aria-atomic="true"]');
      expect(liveRegions).toHaveLength(2);

      // Desktop wrapper lives inside a `hidden md:grid` container
      const desktopLiveRegion = liveRegions[0];
      expect(desktopLiveRegion.parentElement?.className).toContain("hidden");
      expect(desktopLiveRegion.parentElement?.className).toContain("md:grid");

      // Mobile wrapper itself is hidden on desktop via `md:hidden`
      const mobileLiveRegion = liveRegions[1];
      expect(mobileLiveRegion.className).toContain("md:hidden");
    });
  });
});
