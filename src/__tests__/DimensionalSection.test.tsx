import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act, within } from "@testing-library/react";
import { DimensionalSection } from "@/components/sections/DimensionalSection";

const mockOpenDrinkModal = vi.fn();

vi.mock("@/hooks/useDrinkNavigation", () => ({
  useDrinkNavigation: () => ({
    pendingDrinkId: null,
    openDrinkModal: mockOpenDrinkModal,
    clearPendingDrink: vi.fn(),
  }),
}));

vi.mock("@/hooks/useReducedMotion", () => ({
  useReducedMotion: () => true,
}));

type ObserverRecord = {
  callback: IntersectionObserverCallback;
  elements: Element[];
};

let observerRecords: ObserverRecord[] = [];

const setMatchMedia = (isMobile: boolean) => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: isMobile,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

beforeEach(() => {
  mockOpenDrinkModal.mockClear();
  observerRecords = [];

  class MockIntersectionObserver implements IntersectionObserver {
    readonly root = null;
    readonly rootMargin = "";
    readonly thresholds = [];
    private record: ObserverRecord;

    constructor(callback: IntersectionObserverCallback) {
      this.record = { callback, elements: [] };
      observerRecords.push(this.record);
    }

    observe(element: Element) {
      this.record.elements.push(element);
    }

    unobserve() {}
    disconnect() {}
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DimensionalSection — desktop layout", () => {
  beforeEach(() => {
    setMatchMedia(false);
  });

  it("opens drink modal when clicking or pressing Enter on a desktop heatmap row", () => {
    render(<DimensionalSection />);

    // Both desktop and mobile wrappers render DesktopHeatmap in jsdom; interact with the first instance
    const suenoRows = screen.getAllByRole("button", { name: /^Sueno:/i });
    fireEvent.click(suenoRows[0]);
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(1);

    mockOpenDrinkModal.mockClear();

    const chinolaRows = screen.getAllByRole("button", { name: /^Chinola:/i });
    fireEvent.keyDown(chinolaRows[0], { key: "Enter" });
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(2);

    mockOpenDrinkModal.mockClear();

    fireEvent.keyDown(chinolaRows[0], { key: " " });
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(2);
  });

  it("opens drink modal when clicking a narrative drink thumbnail button", () => {
    render(<DimensionalSection />);

    // "Chinola" appears in multiple narrative steps (drink id 2)
    const chinolaThumbnails = screen.getAllByRole("button", {
      name: /View .*Chinola/i,
    });
    expect(chinolaThumbnails.length).toBeGreaterThan(0);

    fireEvent.click(chinolaThumbnails[0]);
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(2);
  });

  it("toggles activeDimension when clicking or pressing Enter on desktop column headers", () => {
    render(<DimensionalSection />);

    const boozyHeaders = screen.getAllByRole("button", {
      name: /Highlight Boozy dimension/i,
    });
    const refreshingHeaders = screen.getAllByRole("button", {
      name: /Highlight Refreshing dimension/i,
    });

    expect(boozyHeaders[0]).toHaveAttribute("aria-pressed", "false");
    expect(refreshingHeaders[0]).toHaveAttribute("aria-pressed", "false");

    // Click Boozy column header -> active
    fireEvent.click(boozyHeaders[0]);
    expect(boozyHeaders[0]).toHaveAttribute("aria-pressed", "true");
    expect(refreshingHeaders[0]).toHaveAttribute("aria-pressed", "false");

    // Click Boozy again -> clears activeDimension
    fireEvent.click(boozyHeaders[0]);
    expect(boozyHeaders[0]).toHaveAttribute("aria-pressed", "false");

    // Press Enter on Refreshing -> active
    fireEvent.keyDown(refreshingHeaders[0], { key: "Enter" });
    expect(refreshingHeaders[0]).toHaveAttribute("aria-pressed", "true");

    // Press Space on Refreshing -> clears activeDimension
    fireEvent.keyDown(refreshingHeaders[0], { key: " " });
    expect(refreshingHeaders[0]).toHaveAttribute("aria-pressed", "false");
  });

  it("updates activeDimension cleanly via IntersectionObserver after manual column click", () => {
    render(<DimensionalSection />);

    const boozyHeaders = screen.getAllByRole("button", {
      name: /Highlight Boozy dimension/i,
    });
    const sweetHeaders = screen.getAllByRole("button", {
      name: /Highlight Sweet dimension/i,
    });

    // Manually activate Boozy (index 0)
    fireEvent.click(boozyHeaders[0]);
    expect(boozyHeaders[0]).toHaveAttribute("aria-pressed", "true");

    // Simulate scrolling so narrative step index 2 (Sweet) intersects
    // observerRecords[2] corresponds to step index 2 (Sweet)
    const sweetObserver = observerRecords.find((rec) =>
      rec.elements.some((el) => el.textContent?.includes("Sweet")),
    );
    expect(sweetObserver).toBeDefined();

    act(() => {
      sweetObserver!.callback(
        [
          {
            isIntersecting: true,
            target: sweetObserver!.elements[0],
          } as IntersectionObserverEntry,
        ],
        {} as IntersectionObserver,
      );
    });

    expect(sweetHeaders[0]).toHaveAttribute("aria-pressed", "true");
    expect(boozyHeaders[0]).toHaveAttribute("aria-pressed", "false");
  });
});

describe("DimensionalSection — mobile layout", () => {
  beforeEach(() => {
    setMatchMedia(true);
  });

  it("renders MobileHeatmap with role='region' instead of role='img'", () => {
    render(<DimensionalSection />);

    const regions = screen.getAllByRole("region", {
      name: /Compact dimensional scores for 15 cocktails/i,
    });
    expect(regions.length).toBeGreaterThan(0);

    const imgWrappers = screen.queryAllByRole("img", {
      name: /Compact dimensional scores/i,
    });
    expect(imgWrappers).toHaveLength(0);
  });

  it("opens drink modal when clicking a mobile drink card", () => {
    render(<DimensionalSection />);

    const region = screen.getAllByRole("region", {
      name: /Compact dimensional scores for 15 cocktails/i,
    })[0];
    const suenoCard = within(region).getByRole("button", { name: /^Sueno:/i });
    fireEvent.click(suenoCard);
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(1);
  });

  it("toggles activeDimension and bar dimming via mobile dimension filter pills", () => {
    render(<DimensionalSection />);

    const region = screen.getAllByRole("region", {
      name: /Compact dimensional scores for 15 cocktails/i,
    })[0];
    const filterGroup = within(region).getByRole("group", {
      name: /Filter by dimension/i,
    });
    const allPill = within(filterGroup).getByRole("button", { name: "All" });
    const refreshingPill = within(filterGroup).getByRole("button", {
      name: "Refreshing",
    });
    const boozyPill = within(filterGroup).getByRole("button", {
      name: "Boozy",
    });

    // Initially "All" is pressed
    expect(allPill).toHaveAttribute("aria-pressed", "true");
    expect(refreshingPill).toHaveAttribute("aria-pressed", "false");

    // Select Refreshing pill
    fireEvent.click(refreshingPill);
    expect(refreshingPill).toHaveAttribute("aria-pressed", "true");
    expect(allPill).toHaveAttribute("aria-pressed", "false");

    // Check dimming on the first drink card (Sueno)
    const suenoCard = within(region).getByRole("button", { name: /^Sueno:/i });
    const boozyLabel = Array.from(suenoCard.querySelectorAll("span")).find(
      (el) => el.textContent === "Boozy",
    );
    const refreshingLabel = Array.from(suenoCard.querySelectorAll("span")).find(
      (el) => el.textContent === "Refreshing",
    );
    expect(boozyLabel?.parentElement).toHaveStyle({ opacity: "0.35" });
    expect(refreshingLabel?.parentElement).toHaveStyle({ opacity: "1" });

    // Tapping Refreshing again clears activeDimension back to All
    fireEvent.click(refreshingPill);
    expect(refreshingPill).toHaveAttribute("aria-pressed", "false");
    expect(allPill).toHaveAttribute("aria-pressed", "true");
    expect(boozyLabel?.parentElement).toHaveStyle({ opacity: "1" });

    // Select Boozy, then click All to reset
    fireEvent.click(boozyPill);
    expect(boozyPill).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(allPill);
    expect(boozyPill).toHaveAttribute("aria-pressed", "false");
    expect(allPill).toHaveAttribute("aria-pressed", "true");
  });
});
