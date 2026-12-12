import type { Drink } from "@/data/types";

export const DRINK_SHORT_NAMES: Record<number, string> = {
  1: "Sueño",
  2: "Chinola",
  3: "Coco Concon",
  4: "Mabí",
  5: "Negroni",
  6: "Fuego y Humo",
  7: "Cafecito",
  8: "El Sazón",
  9: "Habichuela",
  10: "Tabaquero",
  11: "Piña Fantasma",
  12: "Malta Flip",
  13: "Mamajuana",
  14: "Mabí NA",
  15: "Guarapo",
};

export const getDrinkShortName = (drink: Pick<Drink, "id" | "name">): string =>
  DRINK_SHORT_NAMES[drink.id] ?? drink.name.split(" ")[0];
