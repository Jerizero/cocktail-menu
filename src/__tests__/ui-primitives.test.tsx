import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Subheading } from "@/components/ui/Subheading";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { drinks } from "@/data/drinks";

beforeEach(() => {
  window.scrollTo = vi.fn();
  globalThis.IntersectionObserver = class IntersectionObserver {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
    takeRecords = vi.fn(() => []);
    root = null;
    rootMargin = "";
    thresholds = [];
  };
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

describe("Eyebrow", () => {
  it("renders default p tag with uppercase tracking-wider and text-eyebrow", () => {
    render(<Eyebrow>Test Label</Eyebrow>);
    const el = screen.getByText("Test Label");
    expect(el.tagName).toBe("P");
    expect(el).toHaveClass("text-eyebrow", "uppercase", "tracking-wider", "font-semibold");
  });

  it("supports configurable h3 and span tags", () => {
    const { rerender } = render(<Eyebrow as="h3">Section Eyebrow</Eyebrow>);
    expect(screen.getByRole("heading", { level: 3, name: "Section Eyebrow" })).toBeInTheDocument();

    rerender(<Eyebrow as="span">Inline Eyebrow</Eyebrow>);
    expect(screen.getByText("Inline Eyebrow").tagName).toBe("SPAN");
  });
});

describe("Subheading", () => {
  it("renders section tier by default", () => {
    render(<Subheading>Section Title</Subheading>);
    const heading = screen.getByRole("heading", { level: 3, name: "Section Title" });
    expect(heading).toHaveClass("font-serif", "text-subheading");
  });

  it("renders card tier when requested", () => {
    render(<Subheading tier="card">Card Title</Subheading>);
    const heading = screen.getByRole("heading", { level: 3, name: "Card Title" });
    expect(heading).toHaveClass("font-serif", "text-card-title");
  });
});

describe("SurfaceCard", () => {
  it("renders tokenized card radius and padding variants", () => {
    const { rerender, container } = render(
      <SurfaceCard padding="compact">Compact</SurfaceCard>
    );
    expect(container.firstChild).toHaveClass("rounded-card", "px-4", "py-3");

    rerender(<SurfaceCard padding="default">Default</SurfaceCard>);
    expect(container.firstChild).toHaveClass("rounded-card", "p-5");

    rerender(<SurfaceCard padding="spacious" radius="modal">Spacious</SurfaceCard>);
    expect(container.firstChild).toHaveClass("rounded-modal", "p-6");
  });
});

describe("DrinkModal heading hierarchy and surfaces", () => {
  it("renders h2 followed by h3 eyebrows with zero h4 elements", () => {
    const drink = drinks.find((d) => d.batchSpecs && d.testedNotes && d.openQuestions) ?? drinks[0];
    const { container } = render(
      <DrinkModal drink={drink} onClose={vi.fn()} hasNext={true} onNext={vi.fn()} />
    );

    const h2s = container.querySelectorAll("h2");
    const h3s = container.querySelectorAll("h3");
    const h4s = container.querySelectorAll("h4");

    expect(h2s.length).toBe(1);
    expect(h3s.length).toBeGreaterThanOrEqual(4);
    expect(h4s.length).toBe(0);

    h3s.forEach((h3) => {
      expect(h3).toHaveClass("text-eyebrow", "tracking-wider", "uppercase");
    });

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass("rounded-modal");
  });
});
