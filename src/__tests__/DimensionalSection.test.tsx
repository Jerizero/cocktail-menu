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

type ObserverRecord = { callback: IntersectionObserverCallback; elements: Element[] };
let observerRecords: ObserverRecord[] = [];

const setMatchMedia = (isMobile: boolean) => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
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
    observe(el: Element) { this.record.elements.push(el); }
    unobserve() {}
    disconnect() {}
    takeRecords(): IntersectionObserverEntry[] { return []; }
  }

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

afterEach(() => vi.unstubAllGlobals());

describe("DimensionalSection — desktop layout", () => {
  beforeEach(() => setMatchMedia(false));

  it("opens drink modal when clicking or pressing Enter/Space on a desktop heatmap row", () => {
    render(<DimensionalSection />);

    fireEvent.click(screen.getAllByRole("button", { name: /^Sueno:/i })[0]);
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(1);

    mockOpenDrinkModal.mockClear();
    const chinolaRow = screen.getAllByRole("button", { name: /^Chinola:/i })[0];
    fireEvent.keyDown(chinolaRow, { key: "Enter" });
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(2);

    mockOpenDrinkModal.mockClear();
    fireEvent.keyDown(chinolaRow, { key: " " });
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(2);
  });

  it("opens drink modal when clicking a narrative drink thumbnail button", () => {
    render(<DimensionalSection />);
    const chinolaThumbnails = screen.getAllByRole("button", { name: /View .*Chinola/i });
    expect(chinolaThumbnails.length).toBeGreaterThan(0);

    fireEvent.click(chinolaThumbnails[0]);
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(2);
  });

  it("toggles activeDimension when clicking or pressing Enter/Space on desktop column headers", () => {
    render(<DimensionalSection />);
    const boozy = screen.getAllByRole("button", { name: /Highlight Boozy dimension/i })[0];
    const refreshing = screen.getAllByRole("button", { name: /Highlight Refreshing dimension/i })[0];

    expect(boozy).toHaveAttribute("aria-pressed", "false");
    expect(refreshing).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(boozy);
    expect(boozy).toHaveAttribute("aria-pressed", "true");
    expect(refreshing).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(boozy);
    expect(boozy).toHaveAttribute("aria-pressed", "false");

    fireEvent.keyDown(refreshing, { key: "Enter" });
    expect(refreshing).toHaveAttribute("aria-pressed", "true");

    fireEvent.keyDown(refreshing, { key: " " });
    expect(refreshing).toHaveAttribute("aria-pressed", "false");
  });

  it("updates activeDimension cleanly via IntersectionObserver after manual column click", () => {
    render(<DimensionalSection />);
    const boozy = screen.getAllByRole("button", { name: /Highlight Boozy dimension/i })[0];
    const sweet = screen.getAllByRole("button", { name: /Highlight Sweet dimension/i })[0];

    fireEvent.click(boozy);
    expect(boozy).toHaveAttribute("aria-pressed", "true");

    const sweetObserver = observerRecords.find((rec) =>
      rec.elements.some((el) => el.textContent?.includes("Sweet")),
    );
    expect(sweetObserver).toBeDefined();

    act(() => {
      sweetObserver!.callback(
        [{ isIntersecting: true, target: sweetObserver!.elements[0] } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    });

    expect(sweet).toHaveAttribute("aria-pressed", "true");
    expect(boozy).toHaveAttribute("aria-pressed", "false");
  });
});

describe("DimensionalSection — mobile layout", () => {
  beforeEach(() => setMatchMedia(true));

  const getMobileRegion = () =>
    screen.getAllByRole("region", { name: /Compact dimensional scores for 15 cocktails/i })[0];

  it("renders MobileHeatmap with role='region' instead of role='img'", () => {
    render(<DimensionalSection />);
    expect(getMobileRegion()).toBeInTheDocument();
    expect(screen.queryAllByRole("img", { name: /Compact dimensional scores/i })).toHaveLength(0);
  });

  it("opens drink modal when clicking a mobile drink card", () => {
    render(<DimensionalSection />);
    fireEvent.click(within(getMobileRegion()).getByRole("button", { name: /^Sueno:/i }));
    expect(mockOpenDrinkModal).toHaveBeenCalledWith(1);
  });

  it("toggles activeDimension and bar dimming via mobile dimension filter pills", () => {
    render(<DimensionalSection />);
    const region = getMobileRegion();
    const filterGroup = within(region).getByRole("group", { name: /Filter by dimension/i });
    const allPill = within(filterGroup).getByRole("button", { name: "All" });
    const refreshingPill = within(filterGroup).getByRole("button", { name: "Refreshing" });
    const boozyPill = within(filterGroup).getByRole("button", { name: "Boozy" });

    expect(allPill).toHaveAttribute("aria-pressed", "true");
    expect(refreshingPill).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(refreshingPill);
    expect(refreshingPill).toHaveAttribute("aria-pressed", "true");
    expect(allPill).toHaveAttribute("aria-pressed", "false");

    const suenoCard = within(region).getByRole("button", { name: /^Sueno:/i });
    const spanByText = (text: string) =>
      Array.from(suenoCard.querySelectorAll("span")).find((el) => el.textContent === text);
    expect(spanByText("Boozy")?.parentElement).toHaveStyle({ opacity: "0.35" });
    expect(spanByText("Refreshing")?.parentElement).toHaveStyle({ opacity: "1" });

    fireEvent.click(refreshingPill);
    expect(refreshingPill).toHaveAttribute("aria-pressed", "false");
    expect(allPill).toHaveAttribute("aria-pressed", "true");
    expect(spanByText("Boozy")?.parentElement).toHaveStyle({ opacity: "1" });

    fireEvent.click(boozyPill);
    expect(boozyPill).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(allPill);
    expect(boozyPill).toHaveAttribute("aria-pressed", "false");
    expect(allPill).toHaveAttribute("aria-pressed", "true");
  });
});
