import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { SiteHeader, NAV_ITEMS } from "@/components/ui/SiteHeader";

type ObserverInstance = {
  callback: IntersectionObserverCallback;
  observed: Element[];
  disconnect: ReturnType<typeof vi.fn<() => void>>;
};

let observers: ObserverInstance[] = [];
const originalIntersectionObserver = globalThis.IntersectionObserver;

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

  globalThis.IntersectionObserver =
    MockIntersectionObserver as unknown as typeof IntersectionObserver;
});

afterEach(() => {
  globalThis.IntersectionObserver = originalIntersectionObserver;
  document.body.innerHTML = "";
});

describe("SiteHeader", () => {
  it("lists NAV_ITEMS in the rendered page section order with #roots right after #menu", () => {
    expect(NAV_ITEMS.map((item) => item.id)).toEqual(
      EXPECTED_ORDER.map((item) => item.id)
    );
    expect(NAV_ITEMS.map((item) => item.label)).toEqual(
      EXPECTED_ORDER.map((item) => item.label)
    );

    render(<SiteHeader />);

    const header = screen.getByRole("banner");
    const desktopButtons = Array.from(header.querySelectorAll("button"))
      .map((btn) => btn.textContent?.trim())
      .filter(Boolean);

    expect(desktopButtons).toEqual(EXPECTED_ORDER.map((item) => item.label));
  });

  it("creates one IntersectionObserver per mount and does not reconnect when activeSection or mobileOpen changes", () => {
    const { unmount } = render(<SiteHeader />);

    expect(observers).toHaveLength(1);
    expect(observers[0].observed.map((el) => el.id)).toEqual(
      EXPECTED_ORDER.map((item) => item.id)
    );
    expect(observers[0].disconnect).not.toHaveBeenCalled();

    // Trigger activeSection change via IntersectionObserver
    const rootsEl = document.getElementById("roots")!;
    act(() => {
      observers[0].callback(
        [{ isIntersecting: true, target: rootsEl } as unknown as IntersectionObserverEntry],
        {} as IntersectionObserver
      );
    });

    expect(observers).toHaveLength(1);
    expect(observers[0].disconnect).not.toHaveBeenCalled();

    // Toggle mobile menu open and closed
    const toggleBtn = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggleBtn);

    const dialog = screen.getByRole("dialog", { name: "Menu navigation" });
    const mobileLabels = Array.from(dialog.querySelectorAll("button")).map(
      (btn) => btn.textContent?.trim()
    );
    expect(mobileLabels).toEqual(EXPECTED_ORDER.map((item) => item.label));

    expect(observers).toHaveLength(1);
    expect(observers[0].disconnect).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(observers).toHaveLength(1);
    expect(observers[0].disconnect).not.toHaveBeenCalled();

    unmount();
    expect(observers[0].disconnect).toHaveBeenCalledTimes(1);
  });
});
