import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, act, waitFor } from "@testing-library/react";
import { HeroSection } from "@/components/sections/HeroSection";

const mockMatchMedia = (matches: boolean) => {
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
};

const setWindowScrollY = (value: number) => {
  Object.defineProperty(window, "scrollY", {
    writable: true,
    configurable: true,
    value,
  });
};

describe("HeroSection scroll progress", () => {
  let mockOffsetHeight = 800;
  let mockOffsetTop = 0;
  let offsetHeightDescriptor: PropertyDescriptor | undefined;
  let offsetTopDescriptor: PropertyDescriptor | undefined;

  beforeEach(() => {
    mockMatchMedia(false);
    mockOffsetHeight = 800;
    mockOffsetTop = 0;
    setWindowScrollY(0);

    offsetHeightDescriptor = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "offsetHeight"
    );
    offsetTopDescriptor = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "offsetTop"
    );

    Object.defineProperty(HTMLElement.prototype, "offsetHeight", {
      configurable: true,
      get() {
        return this.id === "hero" ? mockOffsetHeight : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, "offsetTop", {
      configurable: true,
      get() {
        return this.id === "hero" ? mockOffsetTop : 0;
      },
    });
  });

  afterEach(() => {
    if (offsetHeightDescriptor) {
      Object.defineProperty(HTMLElement.prototype, "offsetHeight", offsetHeightDescriptor);
    }
    if (offsetTopDescriptor) {
      Object.defineProperty(HTMLElement.prototype, "offsetTop", offsetTopDescriptor);
    }
    setWindowScrollY(0);
  });

  it("computes initial collapse progress after layout when page loads mid-hero", async () => {
    setWindowScrollY(400);

    const { container } = render(<HeroSection />);
    const hero = container.querySelector("#hero") as HTMLElement;
    const content = hero.firstElementChild as HTMLElement;

    // scrollY = 400, start = 0, height = 800 => progress = 0.5
    // contentOpacity maps [0, 0.6] -> [1, 0], so 0.5 -> ~0.1667
    // heroMargin was removed so #hero has no scroll-driven negative marginBottom
    await waitFor(() => {
      expect(hero.style.marginBottom).toBe("");
      expect(parseFloat(content.style.opacity)).toBeCloseTo(1 - 0.5 / 0.6, 2);
    });
  });

  it("remeasures hero height and recomputes progress on window resize without scrolling", async () => {
    setWindowScrollY(400);

    const { container } = render(<HeroSection />);
    const hero = container.querySelector("#hero") as HTMLElement;
    const content = hero.firstElementChild as HTMLElement;

    await waitFor(() => {
      expect(hero.style.marginBottom).toBe("");
      expect(parseFloat(content.style.opacity)).toBeCloseTo(1 - 0.5 / 0.6, 2);
    });

    // Simulate viewport resize/rotation doubling hero height without scrollY changing
    // progress becomes 400 / 1600 = 0.25 => contentOpacity = 1 - (0.25 / 0.6)
    mockOffsetHeight = 1600;
    act(() => {
      window.dispatchEvent(new Event("resize"));
    });

    await waitFor(() => {
      expect(hero.style.marginBottom).toBe("");
      expect(parseFloat(content.style.opacity)).toBeCloseTo(1 - 0.25 / 0.6, 2);
    });
  });
});
