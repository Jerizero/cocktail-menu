import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DrinkModal } from "@/components/ui/DrinkModal";
import { drinks } from "@/data/drinks";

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
  window.scrollTo = vi.fn();
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
});

describe("DrinkModal", () => {
  it("renders accessible Previous, Next, and Close buttons with lucide-react icons", () => {
    const onClose = vi.fn();
    const onPrev = vi.fn();
    const onNext = vi.fn();

    render(
      <DrinkModal
        drink={drinks[0]}
        onClose={onClose}
        onPrev={onPrev}
        onNext={onNext}
        hasPrev={true}
        hasNext={true}
      />,
    );

    const prevButton = screen.getByRole("button", { name: "Previous drink" });
    const nextButton = screen.getByRole("button", { name: "Next drink" });
    const closeButton = screen.getByRole("button", { name: "Close" });

    for (const button of [prevButton, nextButton, closeButton]) {
      const svg = button.querySelector("svg");
      expect(svg).toBeInTheDocument();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("stroke-width", "1.75");
      expect(svg).toHaveAttribute("viewBox", "0 0 24 24");
    }

    fireEvent.click(prevButton);
    expect(onPrev).toHaveBeenCalledTimes(1);

    fireEvent.click(nextButton);
    expect(onNext).toHaveBeenCalledTimes(1);

    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("omits Previous and Next buttons when navigation is unavailable", () => {
    render(
      <DrinkModal
        drink={drinks[0]}
        onClose={vi.fn()}
        hasPrev={false}
        hasNext={false}
      />,
    );

    expect(
      screen.queryByRole("button", { name: "Previous drink" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Next drink" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Close" })).toBeInTheDocument();
  });
});
