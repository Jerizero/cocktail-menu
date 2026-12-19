import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";

vi.mock("next/font/google", () => ({
  Playfair_Display: () => ({ variable: "--font-playfair" }),
  Inter: () => ({ variable: "--font-inter" }),
}));

import { metadata } from "@/app/layout";
import { drinks } from "@/data/drinks";
import { inspirations } from "@/data/inspirations";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { Footer } from "@/components/ui/Footer";
import { InspirationSection } from "@/components/sections/InspirationSection";
import { InspirationCard } from "@/components/ui/InspirationCard";

class MockIntersectionObserver implements IntersectionObserver {
  readonly root = null;
  readonly rootMargin = "";
  readonly thresholds: ReadonlyArray<number> = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] { return []; }
}

beforeEach(() => {
  vi.restoreAllMocks();
  globalThis.IntersectionObserver = MockIntersectionObserver;
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: false, media: query, onchange: null,
      addListener: vi.fn(), removeListener: vi.fn(),
      addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn(),
    })),
  });
});

describe("Root layout metadata", () => {
  it("names El Campo in the title and computes the live drink count in the description", () => {
    expect(drinks.length).toBeGreaterThan(0);
    expect(String(metadata.title)).toContain("El Campo");
    expect(String(metadata.description)).toContain(`${drinks.length} cocktails`);
  });
});

describe("SiteHeader brand lockup", () => {
  it("renders the El Campo brand button in desktop and mobile headers and scrolls to #hero on click", () => {
    const heroEl = document.createElement("div");
    heroEl.id = "hero";
    const scrollIntoView = vi.fn();
    heroEl.scrollIntoView = scrollIntoView;
    document.body.appendChild(heroEl);
    try {
      render(<SiteHeader />);
      const brandButtons = screen.getAllByRole("button", { name: /el campo/i });
      expect(brandButtons).toHaveLength(2);
      for (const brandButton of brandButtons) {
        expect(brandButton).toHaveTextContent("El Campo");
        expect(brandButton.querySelector("svg")).not.toBeNull();
      }
      const homeButton = screen.getByRole("button", { name: "Home" });
      expect(brandButtons[0].compareDocumentPosition(homeButton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      fireEvent.click(brandButtons[0]);
      fireEvent.click(brandButtons[1]);
      expect(scrollIntoView).toHaveBeenCalledTimes(2);
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });
    } finally {
      heroEl.remove();
    }
  });
});

describe("Footer branding and section links", () => {
  it("renders El Campo heading, dynamic drink count and dots, and five working section anchor links", () => {
    const { container } = render(<Footer />);
    expect(screen.getByText("El Campo")).toBeInTheDocument();
    expect(screen.getByText(new RegExp(`${drinks.length}-Drink R&D Collection`))).toBeInTheDocument();
    expect(container.querySelectorAll("[data-footer-dot]")).toHaveLength(drinks.length);
    const nav = screen.getByRole("navigation", { name: /footer navigation/i });
    expect(within(nav).getAllByRole("link")).toHaveLength(5);
    for (const [label, href] of [
      ["The Menu", "#menu"], ["Philosophy", "#philosophy"], ["Our Roots", "#roots"],
      ["R&D Lab", "#rnd"], ["The Influences", "#inspiration"],
    ]) {
      expect(within(nav).getByRole("link", { name: label })).toHaveAttribute("href", href);
    }
  });
});

describe("InspirationSection and InspirationCard", () => {
  it("renders all nine influences inside the accessible carousel region", () => {
    const { container } = render(<InspirationSection />);
    const carousel = screen.getByRole("region", { name: "Influences carousel" });
    expect(within(carousel).getAllByRole("article")).toHaveLength(9);
    expect(container.querySelector('[class*="line-clamp"]')).toBeNull();
  });

  it("renders a brand mark on every card, accessible external links for URLs, and no outbound link on Ethos", () => {
    const { container } = render(<InspirationSection />);
    expect(container.querySelectorAll("[data-brand-mark]")).toHaveLength(inspirations.length);
    const expectedUrlCount = inspirations.filter((i) => Boolean(i.url)).length;
    expect(expectedUrlCount).toBe(8);
    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(expectedUrlCount);
    for (const link of links) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }
    const ethos = inspirations.find((i) => i.name === "Ethos")!;
    const { container: ethosContainer } = render(<InspirationCard inspiration={ethos} index={3} />);
    expect(within(ethosContainer).queryByRole("link")).toBeNull();
    expect(within(ethosContainer).getByText("Menu Philosophy")).toBeInTheDocument();
  });

  it("renders full unclamped description, highlight, and keyInsight on every card", () => {
    const casarre = inspirations[0];
    const { container } = render(<InspirationCard inspiration={casarre} index={0} />);
    expect(screen.getByText(casarre.description)).toBeInTheDocument();
    expect(screen.getByText(casarre.highlight!)).toBeInTheDocument();
    expect(screen.getByText(casarre.keyInsight!)).toBeInTheDocument();
    expect(container.querySelector('[class*="line-clamp"]')).toBeNull();
  });
});
