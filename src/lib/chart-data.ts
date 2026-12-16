import { drinks } from "@/data/drinks";
import type { DimensionalScores, Drink } from "@/data/types";

export type DimensionDefinition = { key: keyof DimensionalScores; label: string; initial: string };
export type DimensionStats = {
  key: keyof DimensionalScores; min: number; max: number; rangeLabel: string; minDrinks: Drink[]; maxDrinks: Drink[];
};

export const DIMENSIONS: DimensionDefinition[] = [
  { key: "boozy", label: "Boozy", initial: "B" }, { key: "refreshing", label: "Refreshing", initial: "R" },
  { key: "sweet", label: "Sweet", initial: "S" }, { key: "dry", label: "Dry", initial: "D" },
  { key: "bitter", label: "Bitter", initial: "Bi" }, { key: "tart", label: "Tart", initial: "T" },
  { key: "weight", label: "Weight", initial: "W" }, { key: "complexity", label: "Complexity", initial: "C" },
];

export const SHORT_NAMES: Record<number, string> = {
  1: "Sueño", 2: "Chinola", 3: "Coco Concon", 4: "Mabí", 5: "Negroni",
  6: "Fuego y Humo", 7: "Cafecito", 8: "El Sazón", 9: "Habichuela", 10: "Tabaquero",
  11: "Piña Fantasma", 12: "Malta Flip", 13: "Mamajuana", 14: "Mabí NA", 15: "Guarapo",
};

export const getShortName = (drink: Drink): string => SHORT_NAMES[drink.id] ?? drink.name.split(" ")[0];
export const getAriaShortName = (drink: Drink): string => getShortName(drink).normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export const getDimensionStats = (key: keyof DimensionalScores, dataset: Drink[] = drinks): DimensionStats => {
  if (dataset.length === 0) return { key, min: 0, max: 0, rangeLabel: "0 - 0", minDrinks: [], maxDrinks: [] };
  const vals = dataset.map((d) => d.dimensions[key]);
  const [min, max] = [Math.min(...vals), Math.max(...vals)];
  return {
    key, min, max, rangeLabel: `${min} - ${max}`,
    minDrinks: dataset.filter((d) => d.dimensions[key] === min),
    maxDrinks: dataset.filter((d) => d.dimensions[key] === max),
  };
};

export const DIMENSION_STATS = Object.fromEntries(
  DIMENSIONS.map((d) => [d.key, getDimensionStats(d.key, drinks)])
) as Record<keyof DimensionalScores, DimensionStats>;

export const getHighestComplexityDrink = (dataset: Drink[] = drinks): Drink =>
  dataset.reduce((best, d) => (d.dimensions.complexity > best.dimensions.complexity ? d : best));

export const getLightestRefreshingDrink = (dataset: Drink[] = drinks): Drink =>
  dataset.reduce((best, d) => {
    const [score, bestScore] = [d.dimensions.refreshing - d.dimensions.weight, best.dimensions.refreshing - best.dimensions.weight];
    return score > bestScore || (score === bestScore && d.dimensions.weight < best.dimensions.weight) ? d : best;
  });
