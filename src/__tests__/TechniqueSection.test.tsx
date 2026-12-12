import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { TechniqueSection } from "@/components/sections/TechniqueSection";
import { DrinkNavigationProvider } from "@/hooks/useDrinkNavigation";

function mockMatchMedia(matches = false) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

class MockIntersectionObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

beforeEach(() => {
  mockMatchMedia(false);
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const renderTechniqueSection = () =>
  render(
    <DrinkNavigationProvider>
      <TechniqueSection />
    </DrinkNavigationProvider>,
  );

describe("TechniqueSection", () => {
  it("renders one lucide-react icon beside each category heading", () => {
    renderTechniqueSection();

    for (const label of ["Clarification", "Infusion", "Preparation"]) {
      const heading = screen.getByRole("heading", { level: 3, name: label });
      const svg = heading.querySelector("svg");
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("stroke-width", "1.75");
      expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    }
  });

  it("omits per-card category labels and shows a rotating ChevronDown on every card", () => {
    renderTechniqueSection();

    const milkButton = screen.getByRole("button", {
      name: /Milk clarification \+ backloading/i,
    });
    expect(within(milkButton).queryByText(/^Clarification$/i)).not.toBeInTheDocument();
    expect(milkButton).toHaveAttribute("aria-expanded", "false");

    const chevron = milkButton.querySelector("svg");
    expect(chevron).toBeInTheDocument();
    expect(chevron).toHaveAttribute("aria-hidden", "true");
    expect(chevron).toHaveAttribute("stroke-width", "1.75");
    expect(chevron?.getAttribute("class")).toContain("transition-transform");
    expect(chevron?.getAttribute("class")).not.toContain("rotate-180");

    fireEvent.click(milkButton);

    expect(milkButton).toHaveAttribute("aria-expanded", "true");
    expect(chevron?.getAttribute("class")).toContain("rotate-180");
  });

  it("hides 0 drinks pills for Spice tea and Fat-wash spirits while showing pills for linked techniques", () => {
    renderTechniqueSection();

    expect(screen.queryByText(/0 drinks/i)).not.toBeInTheDocument();

    const spiceTeaButton = screen.getByRole("button", { name: /Spice tea/i });
    expect(within(spiceTeaButton).queryByText(/drink/i)).not.toBeInTheDocument();

    const fatWashButton = screen.getByRole("button", {
      name: /Fat-wash spirits/i,
    });
    expect(within(fatWashButton).queryByText(/drink/i)).not.toBeInTheDocument();

    const cacaoButton = screen.getByRole("button", { name: /Cacao husk tea/i });
    expect(within(cacaoButton).getByText("1 drink")).toBeInTheDocument();
  });

  it("respects reduced motion when rotating the card chevron", () => {
    mockMatchMedia(true);
    renderTechniqueSection();

    const spiceTeaButton = screen.getByRole("button", { name: /Spice tea/i });
    const chevron = spiceTeaButton.querySelector("svg");
    expect(chevron?.getAttribute("class")).not.toContain("transition-transform");

    fireEvent.click(spiceTeaButton);
    expect(chevron?.getAttribute("class")).toContain("rotate-180");
  });
});
