import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState } from "react";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { FlavorMapSection } from "@/components/sections/FlavorMapSection";
import { SpiritSection } from "@/components/sections/SpiritSection";
import { RegionalSection } from "@/components/sections/RegionalSection";
import { DrinkNavigationProvider } from "@/hooks/useDrinkNavigation";
import { drinks } from "@/data/drinks";

let reduceMotionMatches = false;

function installBrowserMocks() {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? reduceMotionMatches : false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  if (typeof window.IntersectionObserver === "undefined") {
    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "";
      readonly thresholds = [];
      disconnect = vi.fn();
      observe = vi.fn();
      takeRecords = () => [];
      unobserve = vi.fn();
    }
    window.IntersectionObserver = MockIntersectionObserver;
  }

  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
}

beforeEach(() => {
  reduceMotionMatches = false;
  installBrowserMocks();
});

const ModalHarness = () => {
  const [index, setIndex] = useState(0);
  const subset = drinks.slice(0, 6);
  return (
    <DrinkModal
      drink={subset[index]}
      onClose={vi.fn()}
      hasPrev={index > 0}
      hasNext={index < subset.length - 1}
      onPrev={() => setIndex((i) => Math.max(0, i - 1))}
      onNext={() => setIndex((i) => Math.min(subset.length - 1, i + 1))}
    />
  );
};

describe("popLayout overlapping transitions", () => {
  it("mounts the incoming DrinkModal immediately on ArrowRight and keeps focus trapped on the active dialog after 5 rapid presses", () => {
    render(<ModalHarness />);

    expect(screen.getByRole("dialog", { name: drinks[0].name })).toBeInTheDocument();

    for (let i = 0; i < 5; i++) {
      fireEvent.keyDown(document, { key: "ArrowRight" });
    }

    const dialogs = screen.getAllByRole("dialog");
    expect(dialogs).toHaveLength(1);
    expect(dialogs[0]).toHaveAttribute("aria-label", drinks[5].name);
    expect(dialogs[0]).toContainElement(document.activeElement as HTMLElement);
  });

  it("supports reduced motion in DrinkModal without losing active dialog state", () => {
    reduceMotionMatches = true;
    render(<ModalHarness />);

    fireEvent.keyDown(document, { key: "ArrowRight" });

    const dialogs = screen.getAllByRole("dialog");
    expect(dialogs).toHaveLength(1);
    expect(dialogs[0]).toHaveAttribute("aria-label", drinks[1].name);
  });

  it("mounts newly selected drink details immediately in FlavorMapSection", () => {
    render(
      <DrinkNavigationProvider>
        <FlavorMapSection />
      </DrinkNavigationProvider>
    );

    const dots = screen.getAllByRole("button");
    fireEvent.click(dots[0]);
    expect(screen.getByRole("heading", { name: drinks[0].name })).toBeInTheDocument();

    fireEvent.click(dots[1]);
    expect(screen.getByRole("heading", { name: drinks[1].name })).toBeInTheDocument();
  });

  it("mounts spirit drink list immediately in SpiritSection when selecting arcs", () => {
    render(
      <DrinkNavigationProvider>
        <SpiritSection />
      </DrinkNavigationProvider>
    );

    const rumArc = screen.getAllByRole("button", { name: /rum/i })[0];
    fireEvent.click(rumArc);
    expect(screen.getByText(/drinks using/i)).toBeInTheDocument();

    const ginArc = screen.getAllByRole("button", { name: /gin/i })[0];
    fireEvent.click(ginArc);
    expect(screen.getByText(/gin/i, { selector: "span" })).toBeInTheDocument();
  });

  it("mounts region details immediately in RegionalSection when switching regions", () => {
    render(
      <DrinkNavigationProvider>
        <RegionalSection />
      </DrinkNavigationProvider>
    );

    const samanaButtons = screen.getAllByRole("button", { name: /samaná/i });
    fireEvent.click(samanaButtons[0]);
    expect(screen.getAllByRole("heading", { name: /samaná/i }).length).toBeGreaterThan(0);

    const tenaresButtons = screen.getAllByRole("button", { name: /tenares/i });
    fireEvent.click(tenaresButtons[0]);
    expect(screen.getAllByRole("heading", { name: /tenares/i }).length).toBeGreaterThan(0);
  });
});
