import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { DrinkCard } from "@/components/ui/DrinkCard";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { HeroSection } from "@/components/sections/HeroSection";
import { drinks } from "@/data/drinks";

let observerCallback: IntersectionObserverCallback | null = null;
let observerOptions: IntersectionObserverInit | undefined;

class MockIntersectionObserver implements IntersectionObserver {
  readonly root: Element | Document | null = null;
  readonly rootMargin: string;
  readonly thresholds: ReadonlyArray<number> = [0];

  constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
    observerCallback = callback;
    observerOptions = options;
    this.rootMargin = options?.rootMargin ?? "0px";
  }

  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  takeRecords = vi.fn(() => []);
}

beforeEach(() => {
  observerCallback = null;
  observerOptions = undefined;

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });

  vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);

  if (!Element.prototype.animate) {
    Element.prototype.animate = vi.fn(() => ({
      cancel: vi.fn(),
      finish: vi.fn(),
      pause: vi.fn(),
      play: vi.fn(),
      reverse: vi.fn(),
      onfinish: null,
      oncancel: null,
      finished: Promise.resolve(),
    })) as unknown as typeof Element.prototype.animate;
  }
});

describe("SectionWrapper", () => {
  it("renders SSR HTML without opacity:0 and with responsive scroll-mt classes", () => {
    const html = renderToStaticMarkup(
      <SectionWrapper id="menu" variant="wide">
        <h2>The Menu</h2>
      </SectionWrapper>
    );

    expect(html).not.toContain("opacity:0");
    expect(html).not.toContain("opacity: 0");
    expect(html).toContain("scroll-mt-14");
    expect(html).toContain("lg:scroll-mt-16");
    expect(html).not.toContain("lg:pr-[15%]");
    expect(html).not.toContain("lg:pl-[15%]");
  });

  it("preserves variant width classes without drift offsets", () => {
    const { container } = render(
      <SectionWrapper id="dimensions" variant="contained">
        <h2>Dimensional Analysis</h2>
      </SectionWrapper>
    );

    const section = container.querySelector("section#dimensions");
    expect(section).not.toBeNull();
    expect(section?.className).toContain("max-w-7xl");
    expect(section?.className).toContain("mx-auto");
    expect(section?.className).toContain("scroll-mt-14");
    expect(section?.className).toContain("lg:scroll-mt-16");
    expect(section?.className).not.toContain("15%");
  });
});

describe("DrinkCard", () => {
  it("renders SSR HTML at opacity 1 without initial hidden styles", () => {
    const html = renderToStaticMarkup(
      <DrinkCard drink={drinks[0]} index={0} onClick={() => {}} />
    );

    const buttonOpenTag = html.slice(0, html.indexOf(">") + 1);
    expect(buttonOpenTag).not.toMatch(/opacity:\s*0(?![.\d])/);
    expect(html).toContain(drinks[0].name);
  });

  it("renders visibly on initial mount and triggers onClick", () => {
    const onClick = vi.fn();
    render(<DrinkCard drink={drinks[0]} index={0} onClick={onClick} />);

    const button = screen.getByRole("button");
    expect(button.style.opacity).not.toBe("0");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});

describe("HeroSection", () => {
  it("does not apply inline negative marginBottom on #hero", () => {
    const { container } = render(<HeroSection />);
    const hero = container.querySelector("#hero") as HTMLElement | null;

    expect(hero).not.toBeNull();
    expect(hero?.style.marginBottom).toBe("");
  });
});

describe("SiteHeader & useScrollSpy", () => {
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

  it("renders desktop nav items in exact DOM order including Influences", () => {
    render(<SiteHeader />);
    const buttons = screen.getAllByRole("button");
    const desktopLabels = buttons
      .map((btn) => btn.textContent?.trim())
      .filter((text): text is string => Boolean(text) && expectedLabels.includes(text));

    expect(desktopLabels).toEqual(expectedLabels);
  });

  it("displays El Campo instead of Menu on mobile header and lists all nav items in mobile drawer", () => {
    render(<SiteHeader />);
    expect(screen.getByText("El Campo")).toBeInTheDocument();
    expect(screen.queryByText(/^Menu$/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const dialog = screen.getByRole("dialog", { name: "Menu navigation" });
    const mobileLabels = Array.from(dialog.querySelectorAll("button")).map(
      (btn) => btn.textContent?.trim()
    );
    expect(mobileLabels).toEqual(expectedLabels);
  });

  it("configures useScrollSpy with header-aligned rootMargin", () => {
    render(<SiteHeader />);
    expect(observerCallback).not.toBeNull();
    expect(observerOptions?.rootMargin).toBe("-80px 0px -55% 0px");
  });
});
