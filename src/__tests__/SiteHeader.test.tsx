import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { SiteHeader } from "@/components/ui/SiteHeader";

vi.mock("@/hooks/useScrollSpy", () => ({
  useScrollSpy: () => "hero",
}));

vi.mock("framer-motion", () => ({
  AnimatePresence: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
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
  mockScrollY = 0;
  mockScrollTo.mockClear();
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";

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
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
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
    expect(buttons).toHaveLength(9);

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
});
