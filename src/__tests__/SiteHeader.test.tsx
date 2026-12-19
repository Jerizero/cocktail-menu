import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
  cleanup,
} from "@testing-library/react";
import { SiteHeader, NAV_ITEMS } from "@/components/ui/SiteHeader";

let holdExitingChildren = false;
let lastRenderedChildren: React.ReactNode = null;

vi.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => {
    if (children) {
      lastRenderedChildren = children;
      return <>{children}</>;
    }
    if (holdExitingChildren && lastRenderedChildren) {
      return <>{lastRenderedChildren}</>;
    }
    lastRenderedChildren = null;
    return null;
  },
  motion: {
    div: ({
      children,
      ...rest
    }: React.HTMLAttributes<HTMLDivElement> & Record<string, unknown>) => {
      const { initial, animate, exit, transition, layoutId, ...props } = rest;
      void initial;
      void animate;
      void exit;
      void transition;
      void layoutId;
      return <div {...props}>{children}</div>;
    },
  },
}));

let mockScrollY = 0;
const mockScrollTo = vi.fn((options?: ScrollToOptions | number, y?: number) => {
  if (typeof options === "number") {
    mockScrollY = y ?? 0;
  } else if (options && typeof options === "object") {
    mockScrollY = options.top ?? 0;
  }
});

let observeMock: ReturnType<typeof vi.fn>;
let disconnectMock: ReturnType<typeof vi.fn>;
let observerConstructorCount: number;

const renderWithSections = () =>
  render(
    <>
      <SiteHeader />
      <main>
        <div id="hero" tabIndex={-1}>
          Hero
        </div>
        <section id="philosophy" tabIndex={-1}>
          Philosophy Section
        </section>
        <button type="button">Aperitivos</button>
      </main>
    </>
  );

beforeEach(() => {
  holdExitingChildren = false;
  lastRenderedChildren = null;
  mockScrollY = 0;
  mockScrollTo.mockClear();
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";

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

  Object.defineProperty(window, "scrollY", {
    get: () => mockScrollY,
    configurable: true,
  });
  window.scrollTo = mockScrollTo as unknown as typeof window.scrollTo;
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  holdExitingChildren = false;
  lastRenderedChildren = null;
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
});

describe("SiteHeader", () => {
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
    const mobileButtons = Array.from(dialog.querySelectorAll("button"));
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

describe("SiteHeader mobile navigation dialog", () => {
  it("renders mobile toggle button with hover, active, and focus-visible states", () => {
    renderWithSections();
    const toggle = screen.getByRole("button", { name: "Open menu" });

    expect(toggle.className).toContain("hover:");
    expect(toggle.className).toContain("active:");
    expect(toggle.className).toContain("focus-visible:");
  });

  it("moves focus into #mobile-nav-dialog and locks body scroll when opened", () => {
    mockScrollY = 240;
    renderWithSections();

    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);

    const dialog = document.getElementById("mobile-nav-dialog");
    expect(dialog).toBeInTheDocument();
    expect(dialog?.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).toHaveTextContent("Home");
    expect(document.body.style.position).toBe("fixed");
    expect(document.body.style.top).toBe("-240px");
  });

  it("traps Tab and Shift+Tab inside #mobile-nav-dialog", () => {
    renderWithSections();

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const dialog = document.getElementById("mobile-nav-dialog")!;
    const buttons = Array.from(dialog.querySelectorAll("button"));
    expect(buttons).toHaveLength(10);

    // Shift+Tab from first wraps to last
    expect(document.activeElement).toBe(buttons[0]);
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);

    // Tab from last wraps to first
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(buttons[0]);

    // If focus somehow lands outside, Tab pulls it back into dialog
    screen.getByRole("button", { name: "Aperitivos" }).focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(buttons[0]);
  });

  it("closes on Escape and restores focus to trigger button", () => {
    mockScrollY = 300;
    renderWithSections();

    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);
    expect(document.getElementById("mobile-nav-dialog")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });

    expect(document.getElementById("mobile-nav-dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(toggle);
    expect(document.body.style.position).toBe("");
    expect(mockScrollTo).toHaveBeenCalledWith({
      top: 300,
      left: 0,
      behavior: "instant",
    });
  });

  it("closes on backdrop click and restores focus to trigger button", () => {
    renderWithSections();

    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);

    const dialog = document.getElementById("mobile-nav-dialog")!;
    fireEvent.click(dialog);

    expect(document.getElementById("mobile-nav-dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(toggle);
    expect(document.body.style.position).toBe("");
  });

  it("closes on toggle button click and restores focus to trigger button", () => {
    renderWithSections();

    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);

    const closeToggle = screen.getByRole("button", { name: "Close menu" });
    fireEvent.click(closeToggle);

    expect(document.getElementById("mobile-nav-dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(toggle);
  });

  it("unlocks body scroll before calling scrollIntoView and focuses target section on link selection", async () => {
    mockScrollY = 150;
    renderWithSections();

    const philosophy = document.getElementById("philosophy")!;
    let bodyPositionDuringScroll = "not-called";
    philosophy.scrollIntoView = vi.fn(() => {
      bodyPositionDuringScroll = document.body.style.position;
    });

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const dialog = document.getElementById("mobile-nav-dialog")!;
    const philosophyBtn = Array.from(dialog.querySelectorAll("button")).find(
      (btn) => btn.textContent === "Philosophy"
    )!;

    fireEvent.click(philosophyBtn);

    await waitFor(() => {
      expect(philosophy.scrollIntoView).toHaveBeenCalledWith({
        behavior: "smooth",
      });
    });

    expect(document.getElementById("mobile-nav-dialog")).not.toBeInTheDocument();
    expect(bodyPositionDuringScroll).toBe("");
    expect(document.activeElement).toBe(philosophy);
  });

  it("respects prefers-reduced-motion when scrolling to target section", async () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    renderWithSections();
    const philosophy = document.getElementById("philosophy")!;
    philosophy.scrollIntoView = vi.fn();

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const dialog = document.getElementById("mobile-nav-dialog")!;
    const philosophyBtn = Array.from(dialog.querySelectorAll("button")).find(
      (btn) => btn.textContent === "Philosophy"
    )!;

    fireEvent.click(philosophyBtn);

    await waitFor(() => {
      expect(philosophy.scrollIntoView).toHaveBeenCalledWith({
        behavior: "auto",
      });
    });
  });

  it("closes the menu, unlocks scroll, and cleans up listeners when viewport crosses lg breakpoint", () => {
    mockScrollY = 250;
    const changeListeners: Array<(e: MediaQueryListEvent) => void> = [];
    const addEventListener = vi.fn(
      (event: string, cb: (e: MediaQueryListEvent) => void) => {
        if (event === "change") changeListeners.push(cb);
      }
    );
    const removeEventListener = vi.fn(
      (event: string, cb: (e: MediaQueryListEvent) => void) => {
        if (event === "change") {
          const idx = changeListeners.indexOf(cb);
          if (idx !== -1) changeListeners.splice(idx, 1);
        }
      }
    );

    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener:
        query === "(min-width: 1024px)" ? addEventListener : vi.fn(),
      removeEventListener:
        query === "(min-width: 1024px)" ? removeEventListener : vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    renderWithSections();
    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);

    expect(document.getElementById("mobile-nav-dialog")).toBeInTheDocument();
    expect(document.body.style.position).toBe("fixed");
    expect(addEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function)
    );
    expect(changeListeners).toHaveLength(1);

    // Non-matching media change should leave the menu open
    act(() => {
      changeListeners[0]({ matches: false } as MediaQueryListEvent);
    });
    expect(document.getElementById("mobile-nav-dialog")).toBeInTheDocument();
    expect(document.body.style.position).toBe("fixed");

    // Crossing >= 1024px closes the menu without focusing hidden mobile trigger
    act(() => {
      changeListeners[0]({ matches: true } as MediaQueryListEvent);
    });

    expect(document.getElementById("mobile-nav-dialog")).not.toBeInTheDocument();
    expect(document.body.style.position).toBe("");
    expect(mockScrollTo).toHaveBeenCalledWith({
      top: 250,
      left: 0,
      behavior: "instant",
    });
    expect(document.activeElement).not.toBe(toggle);
    expect(removeEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function)
    );
    expect(changeListeners).toHaveLength(0);

    // Tab should no longer be trapped after crossing lg breakpoint
    const tabEvent = new KeyboardEvent("keydown", {
      key: "Tab",
      cancelable: true,
    });
    window.dispatchEvent(tabEvent);
    expect(tabEvent.defaultPrevented).toBe(false);
  });

  it("clears stale pending scroll target from a second tap during fade-out when menu reopens", async () => {
    holdExitingChildren = true;
    renderWithSections();

    const philosophy = document.getElementById("philosophy")!;
    const scrollIntoViewMock = vi.fn();
    philosophy.scrollIntoView = scrollIntoViewMock;

    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);

    const dialog = document.getElementById("mobile-nav-dialog")!;
    const philosophyBtn = Array.from(dialog.querySelectorAll("button")).find(
      (btn) => btn.textContent === "Philosophy"
    )!;

    // First tap closes the menu and scrolls to Philosophy
    fireEvent.click(philosophyBtn);
    await waitFor(() => {
      expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
    });

    // Second tap on the still-mounted exiting overlay sets a stale target
    fireEvent.click(philosophyBtn);

    // Finish exit animation and clear prior calls
    holdExitingChildren = false;
    scrollIntoViewMock.mockClear();

    // Later, reopen the menu and dismiss it with Escape
    fireEvent.click(toggle);
    expect(document.getElementById("mobile-nav-dialog")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });

    expect(document.getElementById("mobile-nav-dialog")).not.toBeInTheDocument();
    expect(scrollIntoViewMock).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(toggle);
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
