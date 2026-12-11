import { describe, expect, it } from "vitest";
import {
  CATEGORY_COLORS,
  HEATMAP_SCALE,
  SPIRIT_COLORS,
  getHeatmapColor,
  getHeatmapTextColor,
} from "@/lib/colors";

const CREAM = "#FDFCFA";
const CREAM_DARK = "#F5F0E8";

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((channel) => {
    const sRGB = channel / 255;
    return sRGB <= 0.04045
      ? sRGB / 12.92
      : Math.pow((sRGB + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA: string, hexB: string): number {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return (lighter + 0.05) / (darker + 0.05);
}

function compositeOver(fgHex: string, bgHex: string, alpha: number): string {
  const fg = hexToRgb(fgHex);
  const bg = hexToRgb(bgHex);
  const blended = fg.map((c, i) => Math.round(c * alpha + bg[i] * (1 - alpha)));
  return (
    "#" +
    blended.map((c) => c.toString(16).padStart(2, "0")).join("")
  );
}

describe("WCAG 2.2 color contrast compliance", () => {
  describe("SPIRIT_COLORS", () => {
    it("meets >= 4.5:1 normal text contrast on --cream for every spirit", () => {
      for (const [spirit, color] of Object.entries(SPIRIT_COLORS)) {
        const ratio = contrastRatio(color, CREAM);
        expect(
          ratio,
          `SPIRIT_COLORS.${spirit} (${color}) on ${CREAM} = ${ratio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(4.5);
      }
    });

    it("meets >= 3:1 non-text contrast on --cream-dark for every spirit", () => {
      for (const [spirit, color] of Object.entries(SPIRIT_COLORS)) {
        const ratio = contrastRatio(color, CREAM_DARK);
        expect(
          ratio,
          `SPIRIT_COLORS.${spirit} (${color}) on ${CREAM_DARK} = ${ratio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(3.0);
      }
    });

    it("gives clairin >= 4.5:1 contrast on both --cream and --cream-dark", () => {
      expect(contrastRatio(SPIRIT_COLORS.clairin, CREAM)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(SPIRIT_COLORS.clairin, CREAM_DARK)).toBeGreaterThanOrEqual(4.5);
    });
  });

  describe("CATEGORY_COLORS", () => {
    it("meets >= 4.5:1 normal text contrast on --cream for every category", () => {
      for (const [category, color] of Object.entries(CATEGORY_COLORS)) {
        const ratio = contrastRatio(color, CREAM);
        expect(
          ratio,
          `CATEGORY_COLORS.${category} (${color}) on ${CREAM} = ${ratio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(4.5);
      }
    });

    it("meets >= 3:1 non-text contrast at 0.75 fillOpacity over --cream", () => {
      for (const [category, color] of Object.entries(CATEGORY_COLORS)) {
        const composited = compositeOver(color, CREAM, 0.75);
        const ratio = contrastRatio(composited, CREAM);
        expect(
          ratio,
          `CATEGORY_COLORS.${category} @ 0.75 (${composited}) on ${CREAM} = ${ratio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(3.0);
      }
    });
  });

  describe("HEATMAP_SCALE and getHeatmapTextColor", () => {
    it("meets >= 4.5:1 contrast for every score 0-10", () => {
      for (let score = 0; score <= 10; score++) {
        const bg = getHeatmapColor(score);
        const fg = getHeatmapTextColor(score);
        const ratio = contrastRatio(fg, bg);
        expect(
          ratio,
          `Heatmap score ${score}: ${fg} on ${bg} = ${ratio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(4.5);
      }
    });

    it("covers every stop in HEATMAP_SCALE with >= 4.5:1 contrast", () => {
      const sampleScores = [2, 3, 4, 5, 6, 8, 9, 10];
      expect(sampleScores).toHaveLength(HEATMAP_SCALE.length);

      sampleScores.forEach((score, index) => {
        const bg = getHeatmapColor(score);
        expect(bg).toBe(HEATMAP_SCALE[index]);
        const fg = getHeatmapTextColor(score);
        const ratio = contrastRatio(fg, bg);
        expect(
          ratio,
          `HEATMAP_SCALE[${index}] (${bg}) with ${fg} = ${ratio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(4.5);
      });
    });

    it("preserves a monotonically darkening warm ramp across HEATMAP_SCALE", () => {
      const luminances = HEATMAP_SCALE.map((hex) => relativeLuminance(hex));
      for (let i = 1; i < luminances.length; i++) {
        expect(
          luminances[i],
          `HEATMAP_SCALE[${i}] (${HEATMAP_SCALE[i]}) should be darker than HEATMAP_SCALE[${i - 1}] (${HEATMAP_SCALE[i - 1]})`
        ).toBeLessThan(luminances[i - 1]);
      }
    });
  });
});
