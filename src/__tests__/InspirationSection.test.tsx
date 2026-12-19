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
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => { cb(0); return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

function setupScrollMetrics(carousel: HTMLElement, scrollLeft = 0) {
  let current = scrollLeft;
  Object.defineProperties(carousel, {
    scrollLeft: { get: () => current, set: (v: number) => { current = v; }, configurable: true },
    clientWidth: { value: 800, configurable: true },
    scrollWidth: { value: 2600, configurable: true },
  });
  const scrollByMock = vi.fn();
  carousel.scrollBy = scrollByMock;
  return { scrollByMock, setScrollLeft: (v: number) => { current = v; } };
}

describe("InspirationSection", () => {
  it("renders a focusable carousel region, h3 card headings, and unclamped copy", () => {
    const { container } = render(<InspirationSection />);
    expect(screen.getByRole("region", { name: "Influences carousel" })).toHaveAttribute("tabindex", "0");
    expect(screen.getByRole("heading", { level: 2, name: "The Influences" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Previous influence" })).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("button", { name: "Next influence" })).toBeInTheDocument();

    const cardHeadings = screen.getAllByRole("heading", { level: 3 });
    expect(cardHeadings).toHaveLength(inspirations.length);
    inspirations.forEach((item, i) => {
      expect(cardHeadings[i]).toHaveTextContent(item.name);
      expect(screen.getByText(item.description)).toBeInTheDocument();
      if (item.highlight) expect(screen.getByText(item.highlight)).toBeInTheDocument();
      if (item.keyInsight) expect(screen.getByText(item.keyInsight)).toBeInTheDocument();
    });
    expect(container.querySelector('[class*="line-clamp"]')).toBeNull();
  });

  it("scrolls via buttons and unmodified Arrow keys and marks controls aria-disabled at boundaries", () => {
    render(<InspirationSection />);
    const carousel = screen.getByRole("region", { name: "Influences carousel" });
    const { scrollByMock, setScrollLeft } = setupScrollMetrics(carousel, 0);
    fireEvent.scroll(carousel);

    const prev = screen.getByRole("button", { name: "Previous influence" });
    const next = screen.getByRole("button", { name: "Next influence" });
    expect(prev).toHaveAttribute("aria-disabled", "true");
    expect(next).toHaveAttribute("aria-disabled", "false");

    fireEvent.click(prev);
    expect(scrollByMock).not.toHaveBeenCalled();

    fireEvent.click(next);
    expect(scrollByMock).toHaveBeenCalledWith({ left: 304, behavior: "smooth" });

    setScrollLeft(600);
    fireEvent.scroll(carousel);
    expect(prev).toHaveAttribute("aria-disabled", "false");
    expect(next).toHaveAttribute("aria-disabled", "false");

    fireEvent.click(prev);
    expect(scrollByMock).toHaveBeenLastCalledWith({ left: -304, behavior: "smooth" });

    carousel.focus();
    fireEvent.keyDown(carousel, { key: "ArrowRight" });
    expect(scrollByMock).toHaveBeenLastCalledWith({ left: 304, behavior: "smooth" });
    fireEvent.keyDown(carousel, { key: "ArrowLeft" });
    expect(scrollByMock).toHaveBeenLastCalledWith({ left: -304, behavior: "smooth" });

    scrollByMock.mockClear();
    for (const opts of [{ key: "ArrowLeft", altKey: true }, { key: "ArrowRight", metaKey: true }, { key: "ArrowLeft", ctrlKey: true }, { key: "ArrowRight", shiftKey: true }]) {
      expect(fireEvent.keyDown(carousel, opts)).toBe(true);
    }
    expect(scrollByMock).not.toHaveBeenCalled();

    next.focus();
    setScrollLeft(1800);
    fireEvent.scroll(carousel);
    expect(prev).toHaveAttribute("aria-disabled", "false");
    expect(next).toHaveAttribute("aria-disabled", "true");
    expect(document.activeElement).toBe(next);
    fireEvent.click(next);
    expect(scrollByMock).not.toHaveBeenCalled();
  });

  it("uses instant scroll behavior when prefers-reduced-motion is enabled", () => {
    mockMatchMedia(true);
    render(<InspirationSection />);
    const carousel = screen.getByRole("region", { name: "Influences carousel" });
    const { scrollByMock } = setupScrollMetrics(carousel, 0);
    fireEvent.scroll(carousel);

    fireEvent.click(screen.getByRole("button", { name: "Next influence" }));
    expect(scrollByMock).toHaveBeenLastCalledWith({ left: 304, behavior: "instant" });

    fireEvent.keyDown(carousel, { key: "ArrowRight" });
    expect(scrollByMock).toHaveBeenLastCalledWith({ left: 304, behavior: "instant" });
  });
});
