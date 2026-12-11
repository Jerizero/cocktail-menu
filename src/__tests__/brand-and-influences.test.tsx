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
  readonly root: Element | Document | null = null;
  readonly rootMargin: string = "";
  readonly thresholds: ReadonlyArray<number> = [];
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
}

beforeEach(() => {
  vi.restoreAllMocks();
  globalThis.IntersectionObserver = MockIntersectionObserver;
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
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

describe("Root layout metadata", () => {
  it("names El Campo in the title and computes the live drink count in the description", () => {
    expect(String(metadata.title)).toContain("El Campo");
    expect(String(metadata.description)).toContain(`${drinks.length} cocktails`);
    expect(drinks.length).toBe(15);
  });
});

describe("SiteHeader desktop brand lockup", () => {
  it("renders the El Campo brand button before section nav items and scrolls to #hero on click", () => {
    const heroEl = document.createElement("div");
    heroEl.id = "hero";
    const scrollIntoView = vi.fn();
    heroEl.scrollIntoView = scrollIntoView;
    document.body.appendChild(heroEl);

    try {
      render(<SiteHeader />);
      const brandButton = screen.getByRole("button", {
        name: /el campo/i,
      });
      expect(brandButton).toBeInTheDocument();
      expect(brandButton).toHaveTextContent("El Campo");
      expect(brandButton.querySelector("svg")).not.toBeNull();

      const homeButton = screen.getByRole("button", { name: "Home" });
      expect(
        brandButton.compareDocumentPosition(homeButton) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();

      fireEvent.click(brandButton);
      expect(scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" });
    } finally {
      heroEl.remove();
    }
  });
});

describe("Footer branding and section links", () => {
  it("renders El Campo heading, dynamic drink count, and five working section anchor links", () => {
    render(<Footer />);
    expect(screen.getByText("El Campo")).toBeInTheDocument();
    expect(
      screen.getByText(new RegExp(`${drinks.length}-Drink R&D Collection`))
    ).toBeInTheDocument();

    const nav = screen.getByRole("navigation", { name: /footer navigation/i });
    const links = within(nav).getAllByRole("link");
    expect(links).toHaveLength(5);

    const expected = [
      ["The Menu", "#menu"],
      ["Philosophy", "#philosophy"],
      ["Our Roots", "#roots"],
      ["R&D Lab", "#rnd"],
      ["The Influences", "#inspiration"],
    ];

    for (const [label, href] of expected) {
      const link = within(nav).getByRole("link", { name: label });
      expect(link).toHaveAttribute("href", href);
    }
  });
});

describe("InspirationSection and InspirationCard", () => {
  it("renders all nine influences in a responsive grid without horizontal scroll track", () => {
    const { container } = render(<InspirationSection />);
    const articles = container.querySelectorAll("article");
    expect(articles).toHaveLength(9);

    const grid = container.querySelector(".grid");
    expect(grid).not.toBeNull();
    expect(grid?.className).toContain("grid-cols-1");
    expect(grid?.className).toContain("md:grid-cols-2");
    expect(grid?.className).toContain("lg:grid-cols-3");
    expect(container.querySelector(".overflow-x-auto")).toBeNull();
    expect(container.querySelector(".scrollbar-hide")).toBeNull();
  });

  it("renders a brand mark on every card, accessible external links for URLs, and no outbound link on Ethos", () => {
    const { container } = render(<InspirationSection />);
    const brandMarks = container.querySelectorAll("[data-brand-mark]");
    expect(brandMarks).toHaveLength(inspirations.length);

    const expectedUrlCount = inspirations.filter((i) => Boolean(i.url)).length;
    expect(expectedUrlCount).toBe(8);

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(expectedUrlCount);
    for (const link of links) {
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener noreferrer");
    }

    const ethos = inspirations.find((i) => i.name === "Ethos")!;
    const { container: ethosContainer } = render(
      <InspirationCard inspiration={ethos} index={3} />
    );
    expect(within(ethosContainer).queryByRole("link")).toBeNull();
    expect(within(ethosContainer).getByText("Menu Philosophy")).toBeInTheDocument();
  });

  it("toggles aria-expanded and reveals full unclamped copy on Read more / Show less", () => {
    const casarre = inspirations[0];
    render(<InspirationCard inspiration={casarre} index={0} />);

    const toggle = screen.getByRole("button", { name: /read more/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText(casarre.keyInsight!)).not.toBeInTheDocument();

    const description = screen.getByText(casarre.description);
    expect(description.className).toContain("line-clamp-4");

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(toggle).toHaveTextContent("Show less");
    expect(screen.getByText(casarre.keyInsight!)).toBeInTheDocument();
    expect(description.className).not.toContain("line-clamp-4");

    fireEvent.click(toggle);

    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveTextContent("Read more");
    expect(screen.queryByText(casarre.keyInsight!)).not.toBeInTheDocument();
  });
});
