import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, act, cleanup } from "@testing-library/react";
import { parseDrinkHash } from "@/lib/drinkHash";
import { drinks } from "@/data/drinks";
import { slugify } from "@/lib/utils";
import { MenuSection } from "@/components/sections/MenuSection";
import { DrinkNavigationProvider, useDrinkNavigation } from "@/hooks/useDrinkNavigation";

const mockScrollTo = vi.fn();
const mockScrollIntoView = vi.fn();

// Mock IntersectionObserver for Framer Motion whileInView in jsdom
class MockIntersectionObserver {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

beforeEach(() => {
  mockScrollTo.mockClear();
  mockScrollIntoView.mockClear();

  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";

  window.history.replaceState(null, "", "/");

  Object.defineProperty(window, "scrollY", {
    value: 0,
    writable: true,
    configurable: true,
  });
  window.scrollTo = mockScrollTo as unknown as typeof window.scrollTo;
  Element.prototype.scrollIntoView = mockScrollIntoView;

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
});

afterEach(() => {
  cleanup();
  document.body.style.position = "";
  document.body.style.top = "";
  document.body.style.width = "";
  window.history.replaceState(null, "", "/");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("parseDrinkHash", () => {
  it("resolves all 15 drinks by their slug", () => {
    expect(drinks).toHaveLength(15);
    for (const drink of drinks) {
      const result = parseDrinkHash(`#drink-${drink.slug}`);
      expect(result).toEqual({ status: "found", drink });
    }
  });

  it("resolves drinks by slugified name and accented percent-encoded slugs", () => {
    const elSazon = drinks.find((d) => d.slug === "el-sazon");
    expect(elSazon).toBeDefined();
    expect(parseDrinkHash(`#drink-${slugify(elSazon!.name)}`)).toEqual({
      status: "found",
      drink: elSazon,
    });
    expect(parseDrinkHash("#drink-el-saz%C3%B3n")).toEqual({
      status: "found",
      drink: elSazon,
    });
  });

  it("returns not-found for unknown #drink- slugs and empty slugs", () => {
    expect(parseDrinkHash("#drink-does-not-exist")).toEqual({
      status: "not-found",
      slug: "does-not-exist",
    });
    expect(parseDrinkHash("#drink-")).toEqual({
      status: "not-found",
      slug: "",
    });
  });

  it("returns none for empty or non-drink section hashes", () => {
    expect(parseDrinkHash("")).toEqual({ status: "none" });
    expect(parseDrinkHash("#menu")).toEqual({ status: "none" });
    expect(parseDrinkHash("#philosophy")).toEqual({ status: "none" });
  });
});

describe("MenuSection portal, hash sync, history, and toast", () => {
  it("renders DrinkModal in a document.body portal outside #menu on deep-link load", async () => {
    window.history.replaceState(null, "", "/#drink-negroni-dorado");

    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    const dialog = await screen.findByRole("dialog", { name: "Negroni Dorado" });
    const menuSection = document.getElementById("menu");

    expect(dialog).toBeInTheDocument();
    expect(menuSection).not.toBeNull();
    // Dialog must be portaled into document.body, NOT nested inside #menu
    expect(menuSection!.contains(dialog)).toBe(false);
    expect(document.body.contains(dialog)).toBe(true);
    // Scroll is locked while the valid modal is mounted
    await waitFor(() => {
      expect(document.body.style.position).toBe("fixed");
    });
  });

  it("closes the modal, restores scroll lock, and clears #drink- hash", async () => {
    Object.defineProperty(window, "scrollY", {
      value: 420,
      writable: true,
      configurable: true,
    });
    window.history.replaceState(null, "", "/#drink-negroni-dorado");

    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    await screen.findByRole("dialog", { name: "Negroni Dorado" });
    await waitFor(() => {
      expect(document.body.style.position).toBe("fixed");
    });

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(document.body.style.position).toBe("");
    });

    expect(window.location.hash).toBe("");
    expect(mockScrollTo).toHaveBeenCalledWith({
      top: 420,
      left: 0,
      behavior: "instant",
    });
  });

  it("syncs modal and active category when window.location.hash changes via hashchange", async () => {
    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    act(() => {
      window.location.hash = "#drink-el-sazon";
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });

    const dialog = await screen.findByRole("dialog", { name: "El Sazón" });
    expect(dialog).toBeInTheDocument();

    // Closing via hashchange to empty hash
    act(() => {
      window.history.replaceState(null, "", "/");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("uses pushState when opening from menu, replaceState on next/prev, and closes on popstate", async () => {
    const pushStateSpy = vi.spyOn(window.history, "pushState");
    const replaceStateSpy = vi.spyOn(window.history, "replaceState");

    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    // Click first drink in default "aperitivos" category (Sueño Clarificado)
    fireEvent.click(screen.getByText("Sueño Clarificado"));

    await screen.findByRole("dialog", { name: "Sueño Clarificado" });
    expect(pushStateSpy).toHaveBeenCalledWith(null, "", "#drink-sueno-clarificado");

    // Step to next drink inside modal -> replaceState
    replaceStateSpy.mockClear();
    fireEvent.keyDown(document, { key: "ArrowRight" });

    await screen.findByRole("dialog", { name: "Chinola Eléctrica" });
    expect(replaceStateSpy).toHaveBeenCalledWith(null, "", "#drink-chinola-electrica");

    // Simulate browser Back button -> popstate with cleared hash closes modal
    act(() => {
      window.history.replaceState(null, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    pushStateSpy.mockRestore();
    replaceStateSpy.mockRestore();
  });

  it("handles invalid #drink-<slug> without locking scroll and renders an accessible toast", async () => {
    window.history.replaceState(null, "", "/#drink-does-not-exist");

    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    const toast = await screen.findByRole("status");
    expect(toast).toBeInTheDocument();
    expect(toast).toHaveTextContent(/cocktail not found/i);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // Scroll must remain unlocked
    expect(document.body.style.position).toBe("");
    // Invalid hash must be cleared
    expect(window.location.hash).toBe("");

    // Toast is portaled outside #menu
    const menuSection = document.getElementById("menu");
    expect(menuSection!.contains(toast)).toBe(false);

    // Clicking "Browse the Menu" scrolls to #menu and dismisses the toast
    fireEvent.click(screen.getByRole("button", { name: "Browse the Menu" }));
    expect(mockScrollIntoView).toHaveBeenCalled();

    await waitFor(() => {
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });
  });

  it("pops the pushed history entry when closing a drink opened from the menu", async () => {
    const backSpy = vi.spyOn(window.history, "back");
    const initialLength = window.history.length;

    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    // Open and close first drink -> pushes 1 entry, then pops back to "/"
    fireEvent.click(screen.getByText("Sueño Clarificado"));
    await screen.findByRole("dialog", { name: "Sueño Clarificado" });
    expect(window.location.hash).toBe("#drink-sueno-clarificado");
    expect(window.history.length).toBe(initialLength + 1);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(backSpy).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(document.body.style.position).toBe("");
    });
    expect(window.location.hash).toBe("");

    // Open and close second drink -> reuses the same forward slot instead of accumulating dead entries
    fireEvent.click(screen.getByText("Chinola Eléctrica"));
    await screen.findByRole("dialog", { name: "Chinola Eléctrica" });
    expect(window.location.hash).toBe("#drink-chinola-electrica");
    expect(window.history.length).toBe(initialLength + 1);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(backSpy).toHaveBeenCalledTimes(2);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(window.location.hash).toBe("");

    backSpy.mockRestore();
  });

  it("pops the browser history entry when closing a drink opened via in-page hashchange", async () => {
    const backSpy = vi.spyOn(window.history, "back");

    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    act(() => {
      window.location.hash = "#drink-el-sazon";
      window.dispatchEvent(new PopStateEvent("popstate"));
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });

    await screen.findByRole("dialog", { name: "El Sazón" });
    expect(window.location.hash).toBe("#drink-el-sazon");

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(backSpy).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(document.body.style.position).toBe("");
    });
    expect(window.location.hash).toBe("");

    backSpy.mockRestore();
  });

  it("pops the browser history entry and keeps the toast on in-page invalid #drink- hashchange", async () => {
    const backSpy = vi.spyOn(window.history, "back");
    const replaceStateSpy = vi.spyOn(window.history, "replaceState");

    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    // Let initial mount sync settle before simulating post-mount hash navigation
    await act(async () => {});
    replaceStateSpy.mockClear();

    act(() => {
      window.location.hash = "#drink-does-not-exist";
    });

    const toast = await screen.findByRole("status");
    expect(toast).toBeInTheDocument();
    expect(toast).toHaveTextContent(/cocktail not found/i);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.body.style.position).toBe("");
    expect(backSpy).toHaveBeenCalledTimes(1);
    expect(replaceStateSpy).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(window.location.hash).toBe("");
    });
    expect(screen.getByRole("status")).toBeInTheDocument();

    // Navigating later to a non-drink section hash dismisses the toast
    act(() => {
      window.location.hash = "#menu";
    });

    await waitFor(() => {
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    backSpy.mockRestore();
    replaceStateSpy.mockRestore();
  });

  it("dismisses the not-found toast when the hash changes to a non-drink section like #menu", async () => {
    window.history.replaceState(null, "", "/#drink-does-not-exist");

    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    expect(await screen.findByRole("status")).toBeInTheDocument();

    act(() => {
      window.location.hash = "#menu";
    });

    await waitFor(() => {
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });
  });

  it("closes the modal, clears the hash, and shows the toast on in-page invalid #drink- over a valid drink", async () => {
    window.history.replaceState(null, "", "/#drink-negroni-dorado");

    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    await screen.findByRole("dialog", { name: "Negroni Dorado" });

    // Paste / navigate in-page to an invalid drink hash over the open drink
    act(() => {
      window.location.hash = "#drink-does-not-exist";
    });

    const toast = await screen.findByRole("status");
    expect(toast).toHaveTextContent(/cocktail not found/i);

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(document.body.style.position).toBe("");
      expect(window.location.hash).toBe("");
    });
    expect(screen.getByRole("status")).toBeInTheDocument();

    // Navigating to a valid drink afterward must open it and clear the toast
    act(() => {
      window.location.hash = "#drink-el-sazon";
    });

    await screen.findByRole("dialog", { name: "El Sazón" });
    await waitFor(() => {
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });
  });

  it("clears the hash with replaceState instead of history.back when returning to a drink landing entry", async () => {
    window.history.replaceState(
      { nextKey: "preserve" },
      "",
      "/#drink-negroni-dorado"
    );

    const backSpy = vi.spyOn(window.history, "back");
    const replaceStateSpy = vi.spyOn(window.history, "replaceState");

    render(
      <DrinkNavigationProvider>
        <MenuSection />
      </DrinkNavigationProvider>
    );

    await screen.findByRole("dialog", { name: "Negroni Dorado" });
    expect(window.history.state).toEqual({
      nextKey: "preserve",
      drinkLanding: true,
    });

    // Navigate to a second drink hash in-page
    act(() => {
      window.location.hash = "#drink-el-sazon";
    });
    await screen.findByRole("dialog", { name: "El Sazón" });
    expect(window.location.hash).toBe("#drink-el-sazon");

    // Closing the second drink pops back to the original landing drink
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(backSpy).toHaveBeenCalledTimes(1);
    await screen.findByRole("dialog", { name: "Negroni Dorado" });
    expect(window.location.hash).toBe("#drink-negroni-dorado");

    // Closing the original landing drink must NOT call history.back() (would leave the site)
    backSpy.mockClear();
    replaceStateSpy.mockClear();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(document.body.style.position).toBe("");
    });
    expect(backSpy).not.toHaveBeenCalled();
    expect(replaceStateSpy).toHaveBeenCalledWith(null, "", "/");
    expect(window.location.hash).toBe("");

    backSpy.mockRestore();
    replaceStateSpy.mockRestore();
  });

  it("opens the target drink modal visibly when triggered via openDrinkModal", async () => {
    const ExternalTrigger = () => {
      const { openDrinkModal } = useDrinkNavigation();
      return (
        <button type="button" onClick={() => openDrinkModal(5)}>
          Open Negroni Dorado
        </button>
      );
    };

    render(
      <DrinkNavigationProvider>
        <ExternalTrigger />
        <MenuSection />
      </DrinkNavigationProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: "Open Negroni Dorado" }));

    const dialog = await screen.findByRole("dialog", { name: "Negroni Dorado" });
    expect(dialog).toBeInTheDocument();
    expect(window.location.hash).toBe("#drink-negroni-dorado");
  });
});
