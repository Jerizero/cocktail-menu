import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, cleanup } from "@testing-library/react";
import { MenuSection } from "@/components/sections/MenuSection";
import { getCategoryTabId } from "@/components/ui/CategoryTabs";
import { DrinkNavigationProvider, useDrinkNavigation } from "@/hooks/useDrinkNavigation";
import { drinks } from "@/data/drinks";

const Trigger = ({ drinkId, label }: { drinkId: number; label: string }) => {
  const { openDrinkModal } = useDrinkNavigation();
  return <button type="button" onClick={() => openDrinkModal(drinkId)}>{label}</button>;
};

describe("MenuSection cross-section drink navigation", () => {
  let rafQueue: Array<{ id: number; cb: FrameRequestCallback }>;
  let nextRafId: number;
  const flushNextFrame = () => {
    for (const entry of rafQueue.splice(0, rafQueue.length)) entry.cb(performance.now());
  };

  beforeEach(() => {
    rafQueue = [];
    nextRafId = 1;
    window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
    window.history.replaceState(null, "", "/");
    vi.stubGlobal("IntersectionObserver", class { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn(); });
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn((query: string) => ({
        matches: true, media: query, onchange: null,
        addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
      })),
    });
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
      const id = nextRafId++;
      rafQueue.push({ id, cb });
      return id;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
      rafQueue = rafQueue.filter((entry) => entry.id !== id);
    });
  });

  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });

  it("commits category switch before opening DrinkModal after double-rAF and cancels on rapid click/unmount", () => {
    const first = drinks.find((d) => d.category === "fuertes")!;
    const second = drinks.find((d) => d.category === "refrescantes")!;
    const { unmount } = render(
      <DrinkNavigationProvider>
        <Trigger drinkId={first.id} label="First" />
        <Trigger drinkId={second.id} label="Second" />
        <MenuSection />
      </DrinkNavigationProvider>
    );

    expect(document.getElementById(getCategoryTabId("all"))).toHaveAttribute("aria-selected", "true");
    fireEvent.click(screen.getByRole("button", { name: "First" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    // First rAF commits category switch and schedules second rAF; rapid re-selection cancels pending frames for first drink
    act(() => flushNextFrame());
    expect(document.getElementById(getCategoryTabId("fuertes"))).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Second" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    act(() => flushNextFrame());
    expect(document.getElementById(getCategoryTabId("refrescantes"))).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    act(() => flushNextFrame());
    expect(screen.getByRole("dialog")).toHaveTextContent(second.name);

    fireEvent.click(screen.getByRole("button", { name: "First" }));
    expect(rafQueue.length).toBeGreaterThan(0);
    unmount();
    expect(rafQueue).toHaveLength(0);
  });
});
