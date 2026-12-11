import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { InspirationSection } from "@/components/sections/InspirationSection";
import { inspirations } from "@/data/inspirations";

function mockMatchMedia(matches: boolean) {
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
  takeRecords = vi.fn(() => []);
}

beforeEach(() => {
  mockMatchMedia(false);
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0);
    return 1;
  });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setupScrollMetrics(
  carousel: HTMLElement,
  {
    scrollLeft = 0,
    clientWidth = 800,
    scrollWidth = 2600,
  }: { scrollLeft?: number; clientWidth?: number; scrollWidth?: number }
) {
  let currentScrollLeft = scrollLeft;
  Object.defineProperty(carousel, "scrollLeft", {
    get: () => currentScrollLeft,
    set: (v: number) => {
      currentScrollLeft = v;
    },
    configurable: true,
  });
  Object.defineProperty(carousel, "clientWidth", {
    value: clientWidth,
    configurable: true,
  });
  Object.defineProperty(carousel, "scrollWidth", {
    value: scrollWidth,
    configurable: true,
  });

  const scrollByMock = vi.fn();
  carousel.scrollBy = scrollByMock;
  return {
    scrollByMock,
    setScrollLeft: (value: number) => {
      currentScrollLeft = value;
    },
  };
}

describe("InspirationSection", () => {
  it("renders a keyboard-focusable carousel region with accessible controls", () => {
    render(<InspirationSection />);

    const carousel = screen.getByRole("region", {
      name: "Influences carousel",
    });
    expect(carousel).toHaveAttribute("tabindex", "0");

    const prevButton = screen.getByRole("button", {
      name: "Previous influence",
    });
    const nextButton = screen.getByRole("button", { name: "Next influence" });

    expect(prevButton).toBeInTheDocument();
    expect(nextButton).toBeInTheDocument();
    expect(prevButton).toBeDisabled();
  });

  it("renders h3 headings for all inspiration cards under the h2 section heading", () => {
    render(<InspirationSection />);

    const sectionHeading = screen.getByRole("heading", {
      level: 2,
      name: "The Influences",
    });
    expect(sectionHeading).toBeInTheDocument();

    const cardHeadings = screen.getAllByRole("heading", { level: 3 });
    expect(cardHeadings).toHaveLength(inspirations.length);

    inspirations.forEach((item, index) => {
      expect(cardHeadings[index]).toHaveTextContent(item.name);
    });
  });

  it("renders full unclamped copy without line-clamp classes", () => {
    const { container } = render(<InspirationSection />);

    for (const item of inspirations) {
      expect(screen.getByText(item.description)).toBeInTheDocument();
      if (item.highlight) {
        expect(screen.getByText(item.highlight)).toBeInTheDocument();
      }
      if (item.keyInsight) {
        expect(screen.getByText(item.keyInsight)).toBeInTheDocument();
      }
    }

    expect(container.querySelector('[class*="line-clamp"]')).toBeNull();
  });

  it("scrolls with Previous/Next buttons and disables buttons at scroll boundaries", () => {
    render(<InspirationSection />);

    const carousel = screen.getByRole("region", {
      name: "Influences carousel",
    });
    const { scrollByMock, setScrollLeft } = setupScrollMetrics(carousel, {
      scrollLeft: 0,
      clientWidth: 800,
      scrollWidth: 2600,
    });

    fireEvent.scroll(carousel);

    const prevButton = screen.getByRole("button", {
      name: "Previous influence",
    });
    const nextButton = screen.getByRole("button", { name: "Next influence" });

    expect(prevButton).toBeDisabled();
    expect(nextButton).toBeEnabled();

    fireEvent.click(nextButton);
    expect(scrollByMock).toHaveBeenCalledWith({
      left: 304,
      behavior: "smooth",
    });

    // Simulate scrolling to the middle
    setScrollLeft(600);
    fireEvent.scroll(carousel);
    expect(prevButton).toBeEnabled();
    expect(nextButton).toBeEnabled();

    fireEvent.click(prevButton);
    expect(scrollByMock).toHaveBeenLastCalledWith({
      left: -304,
      behavior: "smooth",
    });

    // Simulate scrolling to the end
    setScrollLeft(1800);
    fireEvent.scroll(carousel);
    expect(prevButton).toBeEnabled();
    expect(nextButton).toBeDisabled();
  });

  it("supports ArrowRight and ArrowLeft keyboard scrolling on the carousel region", () => {
    render(<InspirationSection />);

    const carousel = screen.getByRole("region", {
      name: "Influences carousel",
    });
    const { scrollByMock } = setupScrollMetrics(carousel, {
      scrollLeft: 300,
      clientWidth: 800,
      scrollWidth: 2600,
    });

    carousel.focus();
    fireEvent.keyDown(carousel, { key: "ArrowRight" });
    expect(scrollByMock).toHaveBeenLastCalledWith({
      left: 304,
      behavior: "smooth",
    });

    fireEvent.keyDown(carousel, { key: "ArrowLeft" });
    expect(scrollByMock).toHaveBeenLastCalledWith({
      left: -304,
      behavior: "smooth",
    });
  });

  it("uses instant scroll behavior when prefers-reduced-motion is enabled", () => {
    mockMatchMedia(true);
    render(<InspirationSection />);

    const carousel = screen.getByRole("region", {
      name: "Influences carousel",
    });
    const { scrollByMock } = setupScrollMetrics(carousel, {
      scrollLeft: 0,
      clientWidth: 800,
      scrollWidth: 2600,
    });
    fireEvent.scroll(carousel);

    fireEvent.click(screen.getByRole("button", { name: "Next influence" }));
    expect(scrollByMock).toHaveBeenLastCalledWith({
      left: 304,
      behavior: "instant",
    });

    fireEvent.keyDown(carousel, { key: "ArrowRight" });
    expect(scrollByMock).toHaveBeenLastCalledWith({
      left: 304,
      behavior: "instant",
    });
  });
});
