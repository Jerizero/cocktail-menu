import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useState, type ReactNode } from "react";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { FlavorMapSection } from "@/components/sections/FlavorMapSection";
import { SpiritSection } from "@/components/sections/SpiritSection";
import { RegionalSection } from "@/components/sections/RegionalSection";
import { DrinkNavigationProvider } from "@/hooks/useDrinkNavigation";
import { drinks } from "@/data/drinks";

let reduceMotionMatches = false;

beforeEach(() => {
  reduceMotionMatches = false;
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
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
    window.IntersectionObserver = class {
      readonly root = null;
      readonly rootMargin = "";
      readonly thresholds = [];
      disconnect = vi.fn();
      observe = vi.fn();
      takeRecords = () => [];
      unobserve = vi.fn();
    } as unknown as typeof IntersectionObserver;
  }
  window.scrollTo = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
});

const renderWithNav = (ui: ReactNode) => render(<DrinkNavigationProvider>{ui}</DrinkNavigationProvider>);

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
    const { container } = render(<ModalHarness />);
    expect(screen.getByRole("dialog", { name: drinks[0].name })).toBeInTheDocument();
    for (let i = 0; i < 5; i++) fireEvent.keyDown(document, { key: "ArrowRight" });
    const dialogs = screen.getAllByRole("dialog");
    expect(dialogs).toHaveLength(1);
    expect(dialogs[0]).toHaveAttribute("aria-label", drinks[5].name);
    expect(dialogs[0]).not.toHaveAttribute("inert");
    expect(dialogs[0]).toContainElement(document.activeElement as HTMLElement);
    const exitingPanels = container.querySelectorAll('[aria-hidden="true"].pointer-events-none');
    expect(exitingPanels.length).toBeGreaterThan(0);
    exitingPanels.forEach((panel) => expect(panel).toHaveAttribute("inert"));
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
    renderWithNav(<FlavorMapSection />);
    const dots = screen.getAllByRole("button");
    fireEvent.click(dots[0]);
    expect(screen.getByRole("heading", { name: drinks[0].name })).toBeInTheDocument();
    fireEvent.click(dots[1]);
    expect(screen.getByRole("heading", { name: drinks[1].name })).toBeInTheDocument();
  });

  it("mounts spirit drink list immediately in SpiritSection when selecting arcs", () => {
    renderWithNav(<SpiritSection />);
    fireEvent.click(screen.getAllByRole("button", { name: /rum/i })[0]);
    expect(screen.getByText(/drinks using/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: /gin/i })[0]);
    expect(screen.getByText(/gin/i, { selector: "span" })).toBeInTheDocument();
  });

  it("mounts region details immediately in RegionalSection when switching regions", () => {
    renderWithNav(<RegionalSection />);
    fireEvent.click(screen.getAllByRole("button", { name: /samaná/i })[0]);
    expect(screen.getAllByRole("heading", { name: /samaná/i }).length).toBeGreaterThan(0);
    fireEvent.click(screen.getAllByRole("button", { name: /tenares/i })[0]);
    expect(screen.getAllByRole("heading", { name: /tenares/i }).length).toBeGreaterThan(0);
  });
});
