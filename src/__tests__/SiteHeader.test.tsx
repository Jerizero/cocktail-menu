import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { SiteHeader } from "@/components/ui/SiteHeader";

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
