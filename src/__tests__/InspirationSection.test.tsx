import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { InspirationSection } from "@/components/sections/InspirationSection";
import { inspirations } from "@/data/inspirations";

const mockMatchMedia = (matches: boolean) =>
  Object.defineProperty(window, "matchMedia", {
    writable: true, configurable: true,
    value: vi.fn((media: string) => ({ matches, media, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  });

beforeEach(() => {
  mockMatchMedia(false);
  vi.stubGlobal("IntersectionObserver", class { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn(); });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe("InspirationSection", () => {
  it("renders a responsive grid with h2 section heading, h3 card headings, and expandable card details", () => {
    const { container } = render(<InspirationSection />);
    expect(screen.getByRole("heading", { level: 2, name: "The Influences" })).toBeInTheDocument();
    expect(container.querySelector(".grid")).toBeInTheDocument();

    const cardHeadings = screen.getAllByRole("heading", { level: 3 });
    expect(cardHeadings).toHaveLength(inspirations.length);
    inspirations.forEach((item, i) => {
      expect(cardHeadings[i]).toHaveTextContent(item.name);
      expect(screen.getByText(item.description)).toBeInTheDocument();
      if (item.highlight) expect(screen.getByText(item.highlight)).toBeInTheDocument();
    });

    const readMoreButtons = screen.getAllByRole("button", { name: "Read more" });
    expect(readMoreButtons).toHaveLength(inspirations.length);
    readMoreButtons.forEach((btn) => fireEvent.click(btn));

    inspirations.forEach((item) => {
      if (item.keyInsight) expect(screen.getByText(item.keyInsight)).toBeInTheDocument();
    });
    expect(container.querySelector('[class*="line-clamp"]')).toBeNull();
  });

  it("renders cleanly when prefers-reduced-motion is enabled", () => {
    mockMatchMedia(true);
    render(<InspirationSection />);
    expect(screen.getByRole("heading", { level: 2, name: "The Influences" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(inspirations.length);
  });
});
