import { describe, it, expect } from "vitest";
import { drinks } from "@/data/drinks";
import { DRINK_SHORT_NAMES, getDrinkShortName } from "@/lib/drinkLabels";

describe("drinkLabels", () => {
  it("maps canonical Spanish-accented short names for drinks", () => {
    const byId = (id: number) => drinks.find((d) => d.id === id)!;

    expect(getDrinkShortName(byId(1))).toBe("Sueño");
    expect(getDrinkShortName(byId(4))).toBe("Mabí");
    expect(getDrinkShortName(byId(6))).toBe("Fuego y Humo");
    expect(getDrinkShortName(byId(8))).toBe("El Sazón");
    expect(getDrinkShortName(byId(11))).toBe("Piña Fantasma");
    expect(getDrinkShortName(byId(14))).toBe("Mabí NA");
  });

  it("provides a canonical short name for every drink in the menu", () => {
    for (const drink of drinks) {
      expect(DRINK_SHORT_NAMES[drink.id]).toBeTruthy();
      expect(getDrinkShortName(drink)).toBe(DRINK_SHORT_NAMES[drink.id]);
    }
  });

  it("falls back to the first word of the drink name for unknown IDs", () => {
    expect(getDrinkShortName({ id: 999, name: "Presidente Especial" })).toBe(
      "Presidente"
    );
  });
});
