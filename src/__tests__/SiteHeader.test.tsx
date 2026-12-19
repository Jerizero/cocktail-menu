import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, act } from "@testing-library/react";
import { SiteHeader, NAV_ITEMS } from "@/components/ui/SiteHeader";

describe("SiteHeader", () => {
  let observeMock: ReturnType<typeof vi.fn>;
  let disconnectMock: ReturnType<typeof vi.fn>;
  let observerConstructorCount: number;

  beforeEach(() => {
    observeMock = vi.fn();
    disconnectMock = vi.fn();
    observerConstructorCount = 0;

    class MockIntersectionObserver {
      constructor() {
        observerConstructorCount += 1;
      }
      observe = observeMock;
      unobserve = vi.fn();
      disconnect = disconnectMock;
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = "";
      thresholds = [];
    }

    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("renders Our Roots immediately after The Menu in desktop and mobile navigation", () => {
    render(<SiteHeader />);

    const expectedLabels = [
      "Home",
      "Philosophy",
      "The Menu",
      "Our Roots",
      "Analysis",
      "Flavor Map",
      "Spirits",
      "Techniques",
      "R&D Lab",
      "Influences",
    ];

    const desktopNav = screen.getByRole("navigation");
    const desktopButtons = Array.from(desktopNav.querySelectorAll("button")).filter(
      (btn) => !btn.getAttribute("aria-label")
    );
    expect(desktopButtons.map((btn) => btn.textContent)).toEqual(expectedLabels);

    // Open mobile drawer and verify order there as well
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const dialog = screen.getByRole("dialog", { name: "Menu navigation" });
    const mobileButtons = Array.from(dialog.querySelectorAll("button")).filter(
      (btn) => !btn.getAttribute("aria-label")
    );
    expect(mobileButtons.map((btn) => btn.textContent)).toEqual(expectedLabels);
  });

  it("does not reinitialize IntersectionObserver across re-renders", () => {
    const { rerender } = render(<SiteHeader />);
    expect(observerConstructorCount).toBe(1);
    expect(disconnectMock).not.toHaveBeenCalled();

    rerender(<SiteHeader />);
    expect(observerConstructorCount).toBe(1);
    expect(disconnectMock).not.toHaveBeenCalled();

    // Trigger internal state re-render via mobile drawer toggle
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(observerConstructorCount).toBe(1);
    expect(disconnectMock).not.toHaveBeenCalled();
  });
});

describe("SiteHeader NAV_ITEMS and scroll-spy lifecycle", () => {
  type ObserverInstance = {
    callback: IntersectionObserverCallback;
    observed: Element[];
    disconnect: ReturnType<typeof vi.fn<() => void>>;
  };

  let observers: ObserverInstance[] = [];

  const EXPECTED_ORDER = [
    { id: "hero", label: "Home" },
    { id: "philosophy", label: "Philosophy" },
    { id: "menu", label: "The Menu" },
    { id: "roots", label: "Our Roots" },
    { id: "dimensions", label: "Analysis" },
    { id: "flavor-map", label: "Flavor Map" },
    { id: "spirits", label: "Spirits" },
    { id: "techniques", label: "Techniques" },
    { id: "rnd", label: "R&D Lab" },
    { id: "inspiration", label: "Influences" },
  ];

  beforeEach(() => {
    observers = [];
    document.body.innerHTML = "";

    for (const item of EXPECTED_ORDER) {
      const section = document.createElement("section");
      section.id = item.id;
      document.body.appendChild(section);
    }

    class MockIntersectionObserver implements IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "";
      readonly thresholds: readonly number[] = [];
      private instance: ObserverInstance;

      constructor(callback: IntersectionObserverCallback) {
        this.instance = {
          callback,
          observed: [],
          disconnect: vi.fn(),
        };
        observers.push(this.instance);
      }

      observe(el: Element) {
        this.instance.observed.push(el);
      }

      unobserve() {}

      disconnect() {
        this.instance.disconnect();
      }

      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    }

    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
  });

  it("lists NAV_ITEMS in the rendered page section order with #roots right after #menu", () => {
    expect(NAV_ITEMS.map((item) => item.id)).toEqual(
      EXPECTED_ORDER.map((item) => item.id)
    );
    expect(NAV_ITEMS.map((item) => item.label)).toEqual(
      EXPECTED_ORDER.map((item) => item.label)
    );

    render(<SiteHeader />);

    const header = screen.getByRole("banner");
    const desktopButtons = Array.from(header.querySelectorAll("button:not([aria-label])"))
      .map((btn) => btn.textContent?.trim())
      .filter(Boolean);

    expect(desktopButtons).toEqual(EXPECTED_ORDER.map((item) => item.label));
  });

  it("observes all sections once, keeps observer stable on activeSection change, and disconnects on unmount", () => {
    const { unmount } = render(<SiteHeader />);

    expect(observers).toHaveLength(1);
    expect(observers[0].observed.map((el) => el.id)).toEqual(
      EXPECTED_ORDER.map((item) => item.id)
    );
    expect(observers[0].disconnect).not.toHaveBeenCalled();

    const rootsEl = document.getElementById("roots")!;
    act(() => {
      observers[0].callback(
        [{ isIntersecting: true, target: rootsEl } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver
      );
    });

    expect(observers).toHaveLength(1);
    expect(observers[0].disconnect).not.toHaveBeenCalled();

    unmount();
    expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
