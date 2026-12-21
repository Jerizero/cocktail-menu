import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act, cleanup } from "@testing-library/react";
import { SiteHeader } from "@/components/ui/SiteHeader";

let holdExitingChildren = false;
let lastRenderedChildren: React.ReactNode = null;

vi.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => {
    if (children) {
      lastRenderedChildren = children;
      return <>{children}</>;
    }
    if (holdExitingChildren && lastRenderedChildren) return <>{lastRenderedChildren}</>;
    lastRenderedChildren = null;
    return null;
  },
  motion: {
    div: ({ children, ...rest }: React.HTMLAttributes<HTMLDivElement> & Record<string, unknown>) => {
      const { initial, animate, exit, transition, layoutId, ...props } = rest;
      void initial; void animate; void exit; void transition; void layoutId;
      return <div {...props}>{children}</div>;
    },
  },
}));

let mockScrollY = 0;
const mockScrollTo = vi.fn((options?: ScrollToOptions | number, y?: number) => {
  mockScrollY = typeof options === "number" ? (y ?? 0) : (options?.top ?? 0);
});

const stubMatchMedia = (
  matcher: (query: string) => boolean = () => false,
  handlers?: { add?: ReturnType<typeof vi.fn>; remove?: ReturnType<typeof vi.fn> }
) => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: matcher(query), media: query, onchange: null,
    addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn(),
    addEventListener: query === "(min-width: 1024px)" && handlers?.add ? handlers.add : vi.fn(),
    removeEventListener: query === "(min-width: 1024px)" && handlers?.remove ? handlers.remove : vi.fn(),
  }));
};

const renderWithSections = () => render(
  <>
    <SiteHeader />
    <main>
      <div id="hero" tabIndex={-1}>Hero</div>
      <section id="philosophy" tabIndex={-1}>Philosophy Section</section>
      <button type="button">Aperitivos</button>
    </main>
  </>
);

const resetDom = () => {
  holdExitingChildren = false;
  lastRenderedChildren = null;
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
};

beforeEach(() => {
  resetDom();
  mockScrollY = 0;
  mockScrollTo.mockClear();
  class MockIntersectionObserver {
    observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn();
    takeRecords = vi.fn(() => []); root = null; rootMargin = ""; thresholds = [];
  }
  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
  Object.defineProperty(window, "scrollY", { get: () => mockScrollY, configurable: true });
  window.scrollTo = mockScrollTo as unknown as typeof window.scrollTo;
  stubMatchMedia();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  resetDom();
});

const getDialog = () => document.getElementById("mobile-nav-dialog");
const getNavBtn = (label: string) =>
  Array.from(getDialog()!.querySelectorAll("button")).find((btn) => btn.textContent === label)!;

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
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const dialog = getDialog();
    expect(dialog).toBeInTheDocument();
    expect(dialog?.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).toHaveAccessibleName("Close menu");
    expect(document.body.style.position).toBe("fixed");
    expect(document.body.style.top).toBe("-240px");
  });

  it("traps Tab and Shift+Tab inside #mobile-nav-dialog", () => {
    renderWithSections();
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const buttons = Array.from(getDialog()!.querySelectorAll("button"));
    expect(buttons).toHaveLength(11);
    expect(document.activeElement).toBe(buttons[0]);
    fireEvent.keyDown(window, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(buttons[buttons.length - 1]);
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(buttons[0]);
    screen.getByRole("button", { name: "Aperitivos" }).focus();
    fireEvent.keyDown(window, { key: "Tab" });
    expect(document.activeElement).toBe(buttons[0]);
  });

  it("closes on Escape and restores focus to trigger button", () => {
    mockScrollY = 300;
    renderWithSections();
    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);
    expect(getDialog()).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(getDialog()).not.toBeInTheDocument();
    expect(document.activeElement).toBe(toggle);
    expect(document.body.style.position).toBe("");
    expect(mockScrollTo).toHaveBeenCalledWith({ top: 300, left: 0, behavior: "instant" });
  });

  it("closes on backdrop click and restores focus to trigger button", () => {
    renderWithSections();
    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);
    fireEvent.click(getDialog()!);
    expect(getDialog()).not.toBeInTheDocument();
    expect(document.activeElement).toBe(toggle);
    expect(document.body.style.position).toBe("");
  });

  it("closes on toggle button click and restores focus to trigger button", () => {
    renderWithSections();
    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);
    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(getDialog()).not.toBeInTheDocument();
    expect(document.activeElement).toBe(toggle);
  });

  it("unlocks body scroll before calling scrollIntoView and focuses target section on link selection", async () => {
    mockScrollY = 150;
    renderWithSections();
    const philosophy = document.getElementById("philosophy")!;
    let bodyPositionDuringScroll = "not-called";
    philosophy.scrollIntoView = vi.fn(() => { bodyPositionDuringScroll = document.body.style.position; });
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(getNavBtn("Philosophy"));
    await waitFor(() => expect(philosophy.scrollIntoView).toHaveBeenCalledWith({ behavior: "smooth" }));
    expect(getDialog()).not.toBeInTheDocument();
    expect(bodyPositionDuringScroll).toBe("");
    expect(document.activeElement).toBe(philosophy);
  });

  it("respects prefers-reduced-motion when scrolling to target section", async () => {
    stubMatchMedia((q) => q === "(prefers-reduced-motion: reduce)");
    renderWithSections();
    const philosophy = document.getElementById("philosophy")!;
    philosophy.scrollIntoView = vi.fn();
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    fireEvent.click(getNavBtn("Philosophy"));
    await waitFor(() => expect(philosophy.scrollIntoView).toHaveBeenCalledWith({ behavior: "auto" }));
  });

  it("closes the menu, unlocks scroll, and cleans up listeners when viewport crosses lg breakpoint", () => {
    mockScrollY = 250;
    const changeListeners: Array<(e: MediaQueryListEvent) => void> = [];
    const add = vi.fn((event: string, cb: (e: MediaQueryListEvent) => void) => {
      if (event === "change") changeListeners.push(cb);
    });
    const remove = vi.fn((event: string, cb: (e: MediaQueryListEvent) => void) => {
      const idx = changeListeners.indexOf(cb);
      if (event === "change" && idx !== -1) changeListeners.splice(idx, 1);
    });
    stubMatchMedia(() => false, { add, remove });

    renderWithSections();
    const toggle = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(toggle);
    expect(getDialog()).toBeInTheDocument();
    expect(document.body.style.position).toBe("fixed");
    expect(add).toHaveBeenCalledWith("change", expect.any(Function));
    expect(changeListeners).toHaveLength(1);

    act(() => changeListeners[0]({ matches: false } as MediaQueryListEvent));
    expect(getDialog()).toBeInTheDocument();
    expect(document.body.style.position).toBe("fixed");

    act(() => changeListeners[0]({ matches: true } as MediaQueryListEvent));
    expect(getDialog()).not.toBeInTheDocument();
    expect(document.body.style.position).toBe("");
    expect(mockScrollTo).toHaveBeenCalledWith({ top: 250, left: 0, behavior: "instant" });
    expect(document.activeElement).not.toBe(toggle);
    expect(remove).toHaveBeenCalledWith("change", expect.any(Function));
    expect(changeListeners).toHaveLength(0);

    const tabEvent = new KeyboardEvent("keydown", { key: "Tab", cancelable: true });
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
    const philosophyBtn = getNavBtn("Philosophy");
    fireEvent.click(philosophyBtn);
    await waitFor(() => expect(scrollIntoViewMock).toHaveBeenCalledTimes(1));

    fireEvent.click(philosophyBtn);
    holdExitingChildren = false;
    scrollIntoViewMock.mockClear();

    fireEvent.click(toggle);
    expect(getDialog()).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(getDialog()).not.toBeInTheDocument();
    expect(scrollIntoViewMock).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(toggle);
  });
});
