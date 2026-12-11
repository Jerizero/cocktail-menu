export const SPIRIT_COLORS: Record<string, string> = {
  rum: "var(--spirit-rum)",
  gin: "var(--spirit-gin)",
  cognac: "var(--spirit-cognac)",
  whiskey: "var(--spirit-whiskey)",
  vodka: "var(--spirit-vodka)",
  aquavit: "var(--spirit-aquavit)",
  scotch: "var(--spirit-scotch)",
  rye: "var(--spirit-rye)",
  bourbon: "var(--spirit-bourbon)",
  mezcal: "var(--spirit-mezcal)",
  clairin: "var(--spirit-clairin)",
};

export const CATEGORY_COLORS = {
  aperitivos: "var(--category-aperitivos)",
  caracter: "var(--category-caracter)",
  fuertes: "var(--category-fuertes)",
  refrescantes: "var(--category-refrescantes)",
} as const;

export const HIGHLIGHT_COLOR = "var(--highlight)";

export const HEATMAP_SCALE = [
  "var(--heatmap-0)",
  "var(--heatmap-1)",
  "var(--heatmap-2)",
  "var(--heatmap-3)",
  "var(--heatmap-4)",
  "var(--heatmap-5)",
  "var(--heatmap-6)",
  "var(--heatmap-7)",
] as const;

export const getHeatmapColor = (value: number): string => {
  if (value <= 2) return HEATMAP_SCALE[0];
  if (value <= 3) return HEATMAP_SCALE[1];
  if (value <= 4) return HEATMAP_SCALE[2];
  if (value <= 5) return HEATMAP_SCALE[3];
  if (value <= 6) return HEATMAP_SCALE[4];
  if (value <= 8) return HEATMAP_SCALE[5];
  if (value <= 9) return HEATMAP_SCALE[6];
  return HEATMAP_SCALE[7];
};

export const getHeatmapTextColor = (value: number): string =>
  value >= 7 ? "var(--heatmap-text-high)" : "var(--heatmap-text-low)";
