import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { Eyebrow } from "@/components/ui/Eyebrow";
import { Subheading } from "@/components/ui/Subheading";
import { SurfaceCard } from "@/components/ui/SurfaceCard";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { PhilosophySection } from "@/components/sections/PhilosophySection";
import { drinks } from "@/data/drinks";

beforeEach(() => {
  window.scrollTo = vi.fn();
  globalThis.IntersectionObserver = class { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn(); takeRecords = vi.fn(() => []); root = null; rootMargin = ""; thresholds = []; };
  Object.defineProperty(window, "matchMedia", { writable: true, configurable: true, value: vi.fn((media: string) => ({ matches: false, media, onchange: null, addListener: vi.fn(), removeListener: vi.fn(), addEventListener: vi.fn(), removeEventListener: vi.fn(), dispatchEvent: vi.fn() })) });
});

describe("UI primitives", () => {
  it("Eyebrow renders default p tag and supports h3/span", () => {
    const { rerender } = render(<Eyebrow>Label</Eyebrow>);
    expect(screen.getByText("Label")).toHaveClass("text-eyebrow", "text-text-muted", "uppercase", "tracking-wider", "font-semibold");
    expect(screen.getByText("Label").tagName).toBe("P");
    rerender(<Eyebrow as="h3" tone="amber">Section</Eyebrow>);
    expect(screen.getByRole("heading", { level: 3, name: "Section" })).toHaveClass("text-eyebrow", "text-amber");
    expect(screen.getByRole("heading", { level: 3, name: "Section" })).not.toHaveClass("text-text-muted");
    rerender(<Eyebrow as="span" tone="forest">Inline</Eyebrow>);
    expect(screen.getByText("Inline")).toHaveClass("text-eyebrow", "text-forest");
    expect(screen.getByText("Inline").tagName).toBe("SPAN");
  });

  it("Subheading renders section and card tiers", () => {
    const { rerender } = render(<Subheading>Section Title</Subheading>);
    expect(screen.getByRole("heading", { level: 3, name: "Section Title" })).toHaveClass("font-serif", "text-subheading", "text-text-primary");
    rerender(<Subheading tier="card" tone="amber">Card Title</Subheading>);
    expect(screen.getByRole("heading", { level: 3, name: "Card Title" })).toHaveClass("font-serif", "text-card-title", "text-amber-900");
    expect(screen.getByRole("heading", { level: 3, name: "Card Title" })).not.toHaveClass("text-text-primary");
  });
  it("SurfaceCard renders tokenized radii and padding variants", () => {
    const { rerender, container } = render(<SurfaceCard padding="compact">A</SurfaceCard>);
    expect(container.firstChild).toHaveClass("rounded-card", "px-4", "py-3");
    rerender(<SurfaceCard padding="default">B</SurfaceCard>);
    expect(container.firstChild).toHaveClass("rounded-card", "p-5");
    rerender(<SurfaceCard padding="spacious" radius="modal">C</SurfaceCard>);
    expect(container.firstChild).toHaveClass("rounded-modal", "p-6");
    rerender(<SurfaceCard tone="none" padding="none" className="bg-cream-dark/60 border-border/30 p-4">D</SurfaceCard>);
    expect(container.firstChild).toHaveClass("border", "rounded-card", "bg-cream-dark/60", "border-border/30", "p-4");
    expect(container.firstChild).not.toHaveClass("bg-cream-dark", "border-border");
  });

  it("DrinkModal renders h2 followed by h3 eyebrows with zero h4 elements", () => {
    const drink = drinks.find((d) => d.batchSpecs && d.testedNotes && d.openQuestions) ?? drinks[0];
    const { container } = render(<DrinkModal drink={drink} onClose={vi.fn()} hasNext onNext={vi.fn()} />);
    expect(container.querySelectorAll("h2").length).toBe(1);
    const h3s = container.querySelectorAll("h3");
    expect(h3s.length).toBeGreaterThanOrEqual(4);
    expect(container.querySelectorAll("h4").length).toBe(0);
    h3s.forEach((h3) => expect(h3).toHaveClass("text-eyebrow", "tracking-wider", "uppercase"));
    expect(screen.getByRole("dialog")).toHaveClass("rounded-modal");
    const batchCard = screen.getByText("Batch Specs").parentElement;
    expect(batchCard).toHaveClass("bg-cream-dark/60", "border-border/30", "p-4");
    expect(batchCard).not.toHaveClass("bg-cream-dark", "border-border");
  });
  it("PhilosophySection preserves fixed-header scroll-margin via SectionWrapper", () => {
    expect(render(<PhilosophySection />).container.querySelector("section#philosophy")).toHaveClass("scroll-mt-14", "lg:scroll-mt-16");
  });
});
