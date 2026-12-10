import { describe, it, expect } from "vitest";
import { drinks } from "@/data/drinks";
import {
  DIMENSIONS,
  SHORT_NAMES,
  DIMENSION_STATS,
  getShortName,
  getDimensionStats,
  getHighestComplexityDrink,
  getLightestRefreshingDrink,
} from "@/lib/chart-data";

describe("chart-data", () => {
  it("exports all 8 dimension definitions", () => {
    expect(DIMENSIONS.map((d) => d.key)).toEqual([
      "boozy",
      "refreshing",
      "sweet",
      "dry",
      "bitter",
      "tart",
      "weight",
      "complexity",
    ]);
  });

  it("maps canonical accented short names for all 15 drinks", () => {
    expect(SHORT_NAMES[1]).toBe("Sueño");
    expect(SHORT_NAMES[4]).toBe("Mabí");
    expect(SHORT_NAMES[6]).toBe("Fuego y Humo");
    expect(SHORT_NAMES[8]).toBe("El Sazón");
    expect(SHORT_NAMES[11]).toBe("Piña Fantasma");
    expect(SHORT_NAMES[14]).toBe("Mabí NA");

    for (const drink of drinks) {
      expect(getShortName(drink)).toBe(SHORT_NAMES[drink.id]);
    }
  });

  it("computes exact dimension ranges from drinks dataset", () => {
    expect(DIMENSION_STATS.boozy.rangeLabel).toBe("0 - 8");
    expect(DIMENSION_STATS.refreshing.rangeLabel).toBe("1 - 9");
    expect(DIMENSION_STATS.sweet.rangeLabel).toBe("2 - 8");
    expect(DIMENSION_STATS.dry.rangeLabel).toBe("1 - 7");
    expect(DIMENSION_STATS.bitter.rangeLabel).toBe("0 - 8");
    expect(DIMENSION_STATS.tart.rangeLabel).toBe("0 - 8");
    expect(DIMENSION_STATS.weight.rangeLabel).toBe("2 - 9");
    expect(DIMENSION_STATS.complexity.rangeLabel).toBe("1 - 10");
  });

  it("identifies exact extreme drinks per dimension", () => {
    expect(DIMENSION_STATS.dry.maxDrinks.map((d) => d.id)).toContain(4); // Mabí Burbujas at 7
    expect(DIMENSION_STATS.dry.maxDrinks.map((d) => d.id)).toContain(5); // Negroni Dorado at 7
    expect(DIMENSION_STATS.bitter.minDrinks.map((d) => d.id)).toEqual([15]); // Guarapo y Lima at 0
    expect(DIMENSION_STATS.complexity.minDrinks.map((d) => d.id)).toEqual([15]);
    expect(DIMENSION_STATS.complexity.maxDrinks.map((d) => d.id)).toEqual([1]);
    expect(getDimensionStats("boozy", drinks).minDrinks.map((d) => d.id)).toEqual([15, 14]);
  });

  it("computes highest complexity drink as Sueño Clarificado (10/10)", () => {
    const highest = getHighestComplexityDrink(drinks);
    expect(highest.id).toBe(1);
    expect(highest.name).toBe("Sueño Clarificado");
    expect(highest.dimensions.complexity).toBe(10);
  });

  it("computes lightest and most refreshing highlight dynamically", () => {
    const lightest = getLightestRefreshingDrink(drinks);
    expect(lightest.dimensions.weight).toBe(2);
    expect(lightest.dimensions.refreshing).toBe(9);
    expect(lightest.id).toBe(2);
  });
});
