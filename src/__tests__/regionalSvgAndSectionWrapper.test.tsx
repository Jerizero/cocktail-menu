import { describe, it, expect, beforeEach, vi } from "vitest";
import { render } from "@testing-library/react";
import { RegionalSection } from "@/components/sections/RegionalSection";
import { SectionWrapper } from "@/components/ui/SectionWrapper";
import { DrinkNavigationProvider } from "@/hooks/useDrinkNavigation";

const EXPECTED_COORDS_PER_COMMAND: Record<string, number> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  A: 7,
  Z: 0,
};

function validateSvgPathD(d: string): { valid: boolean; reason?: string } {
  const commandRegex = /([MLHVCSQTAZmlhvcsqtaz])([^MLHVCSQTAZmlhvcsqtaz]*)/g;
  let match: RegExpExecArray | null;
  let commandCount = 0;

  while ((match = commandRegex.exec(d)) !== null) {
    commandCount++;
    const cmd = match[1].toUpperCase();
    const argsStr = match[2].trim();
    const expected = EXPECTED_COORDS_PER_COMMAND[cmd];

    if (expected === 0) {
      if (argsStr.length > 0) {
        return { valid: false, reason: `Command ${cmd} should not have arguments` };
      }
      continue;
    }

    const nums = argsStr.match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? [];
    if (nums.length === 0 || nums.length % expected !== 0) {
      return {
        valid: false,
        reason: `Command ${cmd} received ${nums.length} numbers; expected a positive multiple of ${expected}`,
      };
    }
  }

  if (commandCount === 0) {
    return { valid: false, reason: "Path contains no SVG commands" };
  }

  return { valid: true };
}

beforeEach(() => {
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

  if (typeof window.IntersectionObserver === "undefined") {
    class MockIntersectionObserver implements IntersectionObserver {
      readonly root: Element | Document | null = null;
      readonly rootMargin = "";
      readonly thresholds: ReadonlyArray<number> = [];
      disconnect() {}
      observe() {}
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
      unobserve() {}
    }
    window.IntersectionObserver = MockIntersectionObserver;
  }
});

describe("SectionWrapper", () => {
  it("applies the relative class to its section element", () => {
    const { container } = render(
      <SectionWrapper id="test-section">
        <p>Content</p>
      </SectionWrapper>
    );

    const section = container.querySelector("section#test-section");
    expect(section).not.toBeNull();
    expect(section).toHaveClass("relative");
  });

  it("applies the relative class when wrapped with a bg prop", () => {
    const { container } = render(
      <SectionWrapper
        id="bg-section"
        variant="full-bleed"
        bg="bg-cream-dark/30"
        className="custom-class"
      >
        <div className="absolute inset-0" data-testid="overlay" />
      </SectionWrapper>
    );

    const section = container.querySelector("section#bg-section");
    expect(section).not.toBeNull();
    expect(section).toHaveClass("relative");
    expect(section).toHaveClass("w-full");
    expect(section).toHaveClass("custom-class");
    expect(section?.parentElement).toHaveClass("bg-cream-dark/30");
  });
});

describe("RegionalSection", () => {
  it("renders 6 valid decorative topographic SVG paths inside a relative #roots section", () => {
    const { container } = render(
      <DrinkNavigationProvider>
        <RegionalSection />
      </DrinkNavigationProvider>
    );

    const section = container.querySelector("section#roots");
    expect(section).not.toBeNull();
    expect(section).toHaveClass("relative");

    const overlaySvg = section?.querySelector('div[aria-hidden="true"] > svg[viewBox="0 0 800 400"]');
    expect(overlaySvg).not.toBeNull();

    const paths = overlaySvg?.querySelectorAll("path") ?? [];
    expect(paths).toHaveLength(6);

    for (const path of paths) {
      const d = path.getAttribute("d") ?? "";
      const result = validateSvgPathD(d);
      expect(result.valid, `Invalid path d="${d}": ${result.reason}`).toBe(true);
      expect(d).toMatch(/^M0,\d+\s+C\d+,\d+\s+\d+,\d+\s+600,\d+\s+Q700,\d+\s+800,\d+$/);
    }
  });
});
