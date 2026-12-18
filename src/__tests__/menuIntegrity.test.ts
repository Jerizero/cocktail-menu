import { createElement } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { drinks } from "@/data/drinks";
import { techniques } from "@/data/techniques";
import type { GlassType } from "@/data/types";
import { SpiritBars } from "@/components/charts/SpiritBars";
import { TechniqueSection } from "@/components/sections/TechniqueSection";
import { NarrativeSection } from "@/components/sections/NarrativeSection";

vi.mock("@/hooks/useReducedMotion", () => ({
  useReducedMotion: () => true,
}));

vi.mock("@/hooks/useDrinkNavigation", () => ({
  useDrinkNavigation: () => ({
    openDrinkModal: vi.fn(),
  }),
}));

beforeEach(() => {
  // jsdom does not implement IntersectionObserver (used by framer-motion useInView)
  if (typeof globalThis.IntersectionObserver === "undefined") {
    globalThis.IntersectionObserver = class IntersectionObserver {
      readonly root = null;
      readonly rootMargin = "";
      readonly thresholds: ReadonlyArray<number> = [];
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords(): IntersectionObserverEntry[] {
        return [];
      }
    };
  }

  if (typeof window.matchMedia !== "function") {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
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
  }
});

const GLASS_PATTERNS: { glassType: GlassType; pattern: RegExp }[] = [
  { glassType: "hurricane", pattern: /\bhurricane\b/i },
  { glassType: "rocks", pattern: /\brocks glass\b/i },
  { glassType: "highball", pattern: /\bhighball\b/i },
  { glassType: "coupe", pattern: /\bcoupe\b/i },
  { glassType: "nick-and-nora", pattern: /\bnick\s*(?:&|and)\s*nora\b/i },
  { glassType: "spritz", pattern: /\bspritz glass\b/i },
];

describe("Menu data integrity", () => {
  it("aligns glassware mentioned in drink instructions with visual.glassType", () => {
    for (const drink of drinks) {
      const instructionText = (drink.instructions ?? []).join(" ");
      const matchedGlassTypes = GLASS_PATTERNS.filter(({ pattern }) =>
        pattern.test(instructionText),
      ).map(({ glassType }) => glassType);

      if (matchedGlassTypes.length > 0) {
        expect(
          matchedGlassTypes,
          `${drink.name} (#${drink.id}) instructions mention ${matchedGlassTypes.join(", ")} but visual.glassType is "${drink.visual.glassType}"`,
        ).toContain(drink.visual.glassType);
      }
    }

    const pinaFantasma = drinks.find((d) => d.id === 11);
    expect(pinaFantasma).toBeDefined();
    expect(pinaFantasma!.visual.glassType).toBe("hurricane");
    expect((pinaFantasma!.instructions ?? []).join(" ")).toMatch(/hurricane/i);
  });

  it("enforces no default saline on stirred drinks", () => {
    const stirredDrinks = drinks.filter((d) => d.serviceStyle === "stirred");
    expect(stirredDrinks.length).toBeGreaterThan(0);

    for (const drink of stirredDrinks) {
      const allNotes = drink.notes.join(" ");
      expect(
        allNotes,
        `${drink.name} (#${drink.id}) should not suggest adding or testing saline`,
      ).not.toMatch(/a\/b test.*saline|add saline|drops?\s+(?:of\s+)?saline/i);
    }

    const negroniDorado = drinks.find((d) => d.id === 5);
    expect(negroniDorado).toBeDefined();
    expect(negroniDorado!.notes.join(" ")).toMatch(
      /no default saline in stirred drinks/i,
    );
  });

  it("does not describe Piña Colada as clear in Habichuela Dulce notes", () => {
    const habichuela = drinks.find((d) => d.id === 9);
    expect(habichuela).toBeDefined();
    expect(habichuela!.notes.join(" ")).not.toMatch(/crystal clear/i);
  });

  it("maps techniques.ts entries to valid drink IDs or side projects", () => {
    const validDrinkIds = new Set(drinks.map((d) => d.id));

    for (const technique of techniques) {
      for (const drinkId of technique.usedIn) {
        expect(
          validDrinkIds.has(drinkId),
          `Technique "${technique.id}" references unknown drink ID ${drinkId}`,
        ).toBe(true);
      }

      if (technique.usedIn.length === 0) {
        expect(
          technique.sideProject,
          `Technique "${technique.id}" has empty usedIn and must specify a sideProject`,
        ).toBeTruthy();
      }
    }

    const enzymeClarification = techniques.find(
      (t) => t.id === "enzyme-clarification",
    );
    expect(enzymeClarification).toBeDefined();
    expect(enzymeClarification!.usedIn).toEqual([]);
    expect(enzymeClarification!.sideProject).toBe("Alpine Salt Meadow");

    const pectinexViscosity = techniques.find(
      (t) => t.id === "pectinex-agar-viscosity",
    );
    expect(pectinexViscosity).toBeDefined();
    expect(pectinexViscosity!.category).toBe("preparation");
    expect(pectinexViscosity!.usedIn).toEqual([9]);
    expect(pectinexViscosity!.keyNotes).toMatch(/viscosity/i);
    expect(pectinexViscosity!.keyNotes).toMatch(/thick and rich/i);
    expect(pectinexViscosity!.keyNotes).not.toMatch(/coffee filter/i);

    const clarificationTechniques = techniques.filter(
      (t) => t.category === "clarification",
    );
    for (const technique of clarificationTechniques) {
      expect(
        technique.usedIn,
        `Clarification technique "${technique.id}" must not include Habichuela Dulce (#9), which is NOT clarified`,
      ).not.toContain(9);
    }
  });
});

describe("UI count and copy alignment", () => {
  it("renders unique alcoholic drink count in SpiritBars center label and aria-label", () => {
    const expectedAlcoholicCount = drinks.filter(
      (d) => d.spirits.length > 0,
    ).length;
    const expectedSpiritCount = new Set(drinks.flatMap((d) => d.spirits)).size;

    render(createElement(SpiritBars));

    expect(
      screen.getByText(`${expectedAlcoholicCount} Drinks`),
    ).toBeInTheDocument();
    expect(screen.queryByText("16 Drinks")).not.toBeInTheDocument();

    const chart = screen.getByRole("group");
    expect(chart).toHaveAttribute(
      "aria-label",
      expect.stringContaining(`across ${expectedAlcoholicCount} cocktails`),
    );

    const arcButtons = screen.getAllByRole("button");
    // 10 SVG arc buttons + 10 legend buttons
    expect(arcButtons.length).toBe(expectedSpiritCount * 2);
  });

  it("renders Side project badges instead of 0 drinks in TechniqueSection", () => {
    render(createElement(TechniqueSection));

    expect(screen.queryByText("0 drinks")).not.toBeInTheDocument();

    const sideProjectBadges = screen.getAllByText("Side project");
    const expectedSideProjectCount = techniques.filter(
      (t) => t.usedIn.length === 0,
    ).length;
    expect(sideProjectBadges).toHaveLength(expectedSideProjectCount);

    // Expanding a side-project technique shows its side project name
    const spiceTeaButton = screen.getByRole("button", { name: /spice tea/i });
    fireEvent.click(spiceTeaButton);
    expect(screen.getByText("Coquito")).toBeInTheDocument();

    // Expanding Enzyme clarification shows Alpine Salt Meadow, not Habichuela Dulce
    const enzymeButton = screen.getByRole("button", {
      name: /enzyme clarification/i,
    });
    fireEvent.click(enzymeButton);
    expect(screen.getByText("Alpine Salt Meadow")).toBeInTheDocument();
    expect(screen.queryByText("Habichuela Dulce")).not.toBeInTheDocument();

    // Expanding Pectinex + agar-agar viscosity shows Habichuela Dulce
    const viscosityButton = screen.getByRole("button", {
      name: /pectinex \+ agar-agar viscosity/i,
    });
    fireEvent.click(viscosityButton);
    expect(screen.getByText("Habichuela Dulce")).toBeInTheDocument();
  });

  it("describes Coco Concon as fat-washed into scotch for a highball in NarrativeSection", () => {
    render(createElement(NarrativeSection));

    expect(
      screen.getByText(/fat-washed into scotch for a highball/i),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(/toasted syrup in a swizzle/i),
    ).not.toBeInTheDocument();
  });
});
