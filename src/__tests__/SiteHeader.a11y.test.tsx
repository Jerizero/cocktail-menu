import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  within,
  act,
} from "@testing-library/react";
import { SiteHeader } from "@/components/ui/SiteHeader";

vi.mock("@/hooks/useScrollSpy", () => ({
  useScrollSpy: () => "hero",
}));

vi.mock("framer-motion", async () => {
  const React = await import("react");
  return {
    AnimatePresence: ({ children }: { children: React.ReactNode }) => (
      <>{children}</>
    ),
    motion: {
      div: React.forwardRef<
        HTMLDivElement,
        React.HTMLAttributes<HTMLDivElement> & Record<string, unknown>
      >(function MotionDiv(
        { initial, animate, exit, transition, layoutId, ...props },
        ref
      ) {
        void initial;
        void animate;
        void exit;
        void transition;
        void layoutId;
        return <div ref={ref} {...props} />;
      }),
    },
  };
});

interface MockMediaQueryList {
  matches: boolean;
  media: string;
  addEventListener: ReturnType<typeof vi.fn>;
  removeEventListener: ReturnType<typeof vi.fn>;
  setMatches: (next: boolean) => void;
}

let desktopMediaQuery: MockMediaQueryList;

function createMockMediaQuery(initialMatches = false): MockMediaQueryList {
  const listeners = new Set<() => void>();
  const mql: MockMediaQueryList = {
    matches: initialMatches,
    media: "(min-width: 1024px)",
    addEventListener: vi.fn((event: string, listener: () => void) => {
      if (event === "change") listeners.add(listener);
    }),
    removeEventListener: vi.fn((event: string, listener: () => void) => {
      if (event === "change") listeners.delete(listener);
    }),
    setMatches(next: boolean) {
      mql.matches = next;
      listeners.forEach((listener) => listener());
    },
  };
  return mql;
}

beforeEach(() => {
  window.scrollTo = vi.fn();
  desktopMediaQuery = createMockMediaQuery(false);
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      ...desktopMediaQuery,
      media: query,
      get matches() {
        return desktopMediaQuery.matches;
      },
    }))
  );
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderPageWithHeader() {
  return render(
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1}>
        <section id="hero">Hero</section>
        <section id="philosophy">Philosophy</section>
      </main>
      <footer>Footer</footer>
    </>
  );
}

describe("SiteHeader accessibility", () => {
  it("exposes unique desktop navigation label and aria-current on active section", () => {
    renderPageWithHeader();

    const primaryNav = screen.getByRole("navigation", {
      name: "Primary navigation",
    });
    expect(primaryNav).toBeInTheDocument();

    const homeButton = within(primaryNav).getByRole("button", { name: "Home" });
    const philosophyButton = within(primaryNav).getByRole("button", {
      name: "Philosophy",
    });

    expect(homeButton).toHaveAttribute("aria-current", "location");
    expect(philosophyButton).not.toHaveAttribute("aria-current");
  });

  it("traps focus inside #mobile-nav-dialog, marks landmarks inert, and restores focus on close", () => {
    renderPageWithHeader();

    const header = document.querySelector("header")!;
    const main = document.querySelector("main")!;
    const footer = document.querySelector("footer")!;
    const trigger = screen.getByRole("button", { name: "Open menu" });

    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Menu navigation" });
    expect(dialog).toHaveAttribute("id", "mobile-nav-dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog.className).toContain("z-[60]");

    // Background landmarks are inert
    expect(header).toHaveAttribute("inert");
    expect(main).toHaveAttribute("inert");
    expect(footer).toHaveAttribute("inert");

    // In-dialog Close menu button receives initial focus
    const closeButton = within(dialog).getByRole("button", {
      name: "Close menu",
    });
    expect(document.activeElement).toBe(closeButton);

    // Mobile nav has distinct aria-label and active aria-current
    const mobileNav = within(dialog).getByRole("navigation", {
      name: "Mobile navigation",
    });
    expect(
      within(mobileNav).getByRole("button", { name: "Home" })
    ).toHaveAttribute("aria-current", "location");
    expect(
      within(mobileNav).getByRole("button", { name: "Philosophy" })
    ).not.toHaveAttribute("aria-current");

    // Shift+Tab from Close menu wraps to last nav item ("Influences")
    const lastNavButton = within(mobileNav).getByRole("button", {
      name: "Influences",
    });
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(lastNavButton);

    // Tab from last nav item wraps back to Close menu
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(closeButton);

    // Clicking Close menu closes dialog, removes inert, and restores focus to trigger
    fireEvent.click(closeButton);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(header).not.toHaveAttribute("inert");
    expect(main).not.toHaveAttribute("inert");
    expect(footer).not.toHaveAttribute("inert");
    expect(document.activeElement).toBe(trigger);
  });

  it("closes #mobile-nav-dialog on Escape and restores focus to trigger", () => {
    renderPageWithHeader();

    const trigger = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it("closes #mobile-nav-dialog and releases inert and scroll lock when crossing the lg breakpoint", () => {
    renderPageWithHeader();

    const header = document.querySelector("header")!;
    const main = document.querySelector("main")!;
    const footer = document.querySelector("footer")!;
    const trigger = screen.getByRole("button", { name: "Open menu" });

    fireEvent.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(header).toHaveAttribute("inert");
    expect(main).toHaveAttribute("inert");
    expect(footer).toHaveAttribute("inert");
    expect(document.body.style.position).toBe("fixed");

    act(() => {
      desktopMediaQuery.setMatches(true);
    });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(header).not.toHaveAttribute("inert");
    expect(main).not.toHaveAttribute("inert");
    expect(footer).not.toHaveAttribute("inert");
    expect(document.body.style.position).toBe("");
    expect(desktopMediaQuery.removeEventListener).toHaveBeenCalledWith(
      "change",
      expect.any(Function)
    );
  });

  it("scrolls to the target section after useScrollLock releases body fixed positioning when navigating from mobile menu", () => {
    renderPageWithHeader();

    const philosophySection = document.getElementById("philosophy")!;
    let bodyPositionDuringScroll: string | null = null;
    let scrollToCallCountDuringScroll = 0;
    const scrollIntoViewMock = vi.fn(() => {
      bodyPositionDuringScroll = document.body.style.position;
      scrollToCallCountDuringScroll = vi.mocked(window.scrollTo).mock.calls.length;
    });
    philosophySection.scrollIntoView = scrollIntoViewMock;

    const trigger = screen.getByRole("button", { name: "Open menu" });
    fireEvent.click(trigger);
    expect(document.body.style.position).toBe("fixed");

    const dialog = screen.getByRole("dialog", { name: "Menu navigation" });
    const mobilePhilosophyButton = within(dialog).getByRole("button", {
      name: "Philosophy",
    });

    fireEvent.click(mobilePhilosophyButton);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.position).toBe("");
    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: "smooth" });
    expect(bodyPositionDuringScroll).toBe("");
    expect(scrollToCallCountDuringScroll).toBe(1);
  });

  it("keeps the header menu trigger open-only to match its static Open menu label", () => {
    renderPageWithHeader();

    const trigger = screen.getByRole("button", { name: "Open menu" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Menu navigation" })).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-label", "Open menu");

    // Clicking the header trigger again does not close the dialog
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Menu navigation" })).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "true");

    // Closing via the in-dialog Close menu button resets aria-expanded
    fireEvent.click(screen.getByRole("button", { name: "Close menu" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("scrolls directly to the target section from desktop navigation", () => {
    renderPageWithHeader();

    const philosophySection = document.getElementById("philosophy")!;
    const scrollIntoViewMock = vi.fn();
    philosophySection.scrollIntoView = scrollIntoViewMock;

    const primaryNav = screen.getByRole("navigation", {
      name: "Primary navigation",
    });
    const desktopPhilosophyButton = within(primaryNav).getByRole("button", {
      name: "Philosophy",
    });

    fireEvent.click(desktopPhilosophyButton);

    expect(scrollIntoViewMock).toHaveBeenCalledTimes(1);
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: "smooth" });
  });
});
