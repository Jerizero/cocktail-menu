import { drinks } from "@/data/drinks";
import type { DimensionalScores, Drink } from "@/data/types";

export interface DimensionDefinition {
  key: keyof DimensionalScores;
  label: string;
  initial: string;
}

export interface DimensionStats {
  key: keyof DimensionalScores;
  min: number;
  max: number;
  rangeLabel: string;
  minDrinks: Drink[];
  maxDrinks: Drink[];
}

export const DIMENSIONS: DimensionDefinition[] = [
  { key: "boozy", label: "Boozy", initial: "B" },
  { key: "refreshing", label: "Refreshing", initial: "R" },
  { key: "sweet", label: "Sweet", initial: "S" },
  { key: "dry", label: "Dry", initial: "D" },
  { key: "bitter", label: "Bitter", initial: "Bi" },
  { key: "tart", label: "Tart", initial: "T" },
  { key: "weight", label: "Weight", initial: "W" },
  { key: "complexity", label: "Complexity", initial: "C" },
];

export const SHORT_NAMES: Record<number, string> = {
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

export const getShortName = (drink: Drink): string =>
  SHORT_NAMES[drink.id] ?? drink.name.split(" ")[0];

export const getDimensionStats = (
  key: keyof DimensionalScores,
  dataset: Drink[] = drinks
): DimensionStats => {
  if (dataset.length === 0) {
    return {
      key,
      min: 0,
      max: 0,
      rangeLabel: "0 - 0",
      minDrinks: [],
      maxDrinks: [],
    };
  }

  let min = Infinity;
  let max = -Infinity;

  for (const drink of dataset) {
    const val = drink.dimensions[key];
    if (val < min) min = val;
    if (val > max) max = val;
  }

  return {
    key,
    min,
    max,
    rangeLabel: `${min} - ${max}`,
    minDrinks: dataset.filter((d) => d.dimensions[key] === min),
    maxDrinks: dataset.filter((d) => d.dimensions[key] === max),
  };
};

export const DIMENSION_STATS: Record<keyof DimensionalScores, DimensionStats> =
  DIMENSIONS.reduce(
    (acc, dim) => {
      acc[dim.key] = getDimensionStats(dim.key, drinks);
      return acc;
    },
    {} as Record<keyof DimensionalScores, DimensionStats>
  );

export const getHighestComplexityDrink = (dataset: Drink[] = drinks): Drink => {
  return dataset.reduce((best, drink) =>
    drink.dimensions.complexity > best.dimensions.complexity ? drink : best
  );
};

export const getLightestRefreshingDrink = (dataset: Drink[] = drinks): Drink => {
  return dataset.reduce((best, drink) => {
    const bestScore = best.dimensions.refreshing - best.dimensions.weight;
    const score = drink.dimensions.refreshing - drink.dimensions.weight;
    if (score > bestScore) return drink;
    if (score === bestScore && drink.dimensions.weight < best.dimensions.weight) {
      return drink;
    }
    return best;
  });
};
