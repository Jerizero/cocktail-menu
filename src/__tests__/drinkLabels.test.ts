import { describe, it, expect } from "vitest";
import { drinks } from "@/data/drinks";
import { DRINK_SHORT_NAMES, getDrinkShortName } from "@/lib/drinkLabels";

describe("drinkLabels", () => {
  it("maps canonical Spanish-accented short names for drinks", () => {
    const byId = (id: number) => drinks.find((d) => d.id === id)!;
    const expected: [number, string][] = [
      [1, "Sueño"], [4, "Mabí"], [6, "Fuego y Humo"],
      [8, "El Sazón"], [11, "Piña Fantasma"], [14, "Mabí NA"],
    ];
    for (const [id, label] of expected) {
      expect(getDrinkShortName(byId(id))).toBe(label);
    }
  });

  it("provides a canonical short name for every drink and falls back to first word", () => {
    for (const drink of drinks) {
      expect(DRINK_SHORT_NAMES[drink.id]).toBeTruthy();
      expect(getDrinkShortName(drink)).toBe(DRINK_SHORT_NAMES[drink.id]);
    }
    expect(getDrinkShortName({ id: 999, name: "Presidente Especial" })).toBe("Presidente");
  });
});
