import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";
import {
  CATEGORY_COLORS,
  HEATMAP_SCALE,
  SPIRIT_COLORS,
  getHeatmapColor,
  getHeatmapTextColor,
} from "@/lib/colors";
import {
  SCATTER_MOBILE_DEFAULT_OPACITY,
  SCATTER_UNSELECTED_MOBILE_TEXT,
  SCATTER_UNSELECTED_OPACITY,
} from "@/components/charts/FlavorScatter";

const GLOBALS_CSS_PATH = resolve(__dirname, "../../app/globals.css");

function parseHexTokensFromBlock(
  css: string,
  pattern: RegExp,
  blockLabel: string
): Record<string, string> {
  const blockMatch = css.match(pattern);
  if (!blockMatch) {
    throw new Error(`Could not find ${blockLabel} block in src/app/globals.css`);
  }

  const tokens: Record<string, string> = {};
  const tokenRegex = /(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g;
  for (const match of blockMatch[1].matchAll(tokenRegex)) {
    tokens[match[1]] = match[2];
  }
  return tokens;
}

const globalsCss = readFileSync(GLOBALS_CSS_PATH, "utf-8");
const cssTokens = parseHexTokensFromBlock(
  globalsCss,
  /:root\s*\{([\s\S]*?)\}/,
  ":root"
);
const darkCssTokens = parseHexTokensFromBlock(
  globalsCss,
  /@utility\s+dark-theme-tokens\s*\{([\s\S]*?)\}/,
  "@utility dark-theme-tokens"
);
const CREAM = cssTokens["--cream"];
const CREAM_DARK = cssTokens["--cream-dark"];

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

    it("meets >= 3:1 non-text contrast at SCATTER_UNSELECTED_OPACITY over --cream", () => {
      for (const [category, color] of Object.entries(CATEGORY_COLORS)) {
        const composited = compositeOver(color, CREAM, SCATTER_UNSELECTED_OPACITY);
        const ratio = contrastRatio(composited, CREAM);
        expect(
          ratio,
          `CATEGORY_COLORS.${category} @ ${SCATTER_UNSELECTED_OPACITY} (${composited}) on ${CREAM} = ${ratio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(3.0);
      }
    });

    it("meets >= 4.5:1 text contrast for mobile scatter in-dot labels in unselected and default states", () => {
      for (const [category, color] of Object.entries(CATEGORY_COLORS)) {
        const unselectedDot = compositeOver(color, CREAM, SCATTER_UNSELECTED_OPACITY);
        const unselectedRatio = contrastRatio(SCATTER_UNSELECTED_MOBILE_TEXT, unselectedDot);
        expect(
          unselectedRatio,
          `Mobile unselected text ${SCATTER_UNSELECTED_MOBILE_TEXT} on ${category} @ ${SCATTER_UNSELECTED_OPACITY} (${unselectedDot}) = ${unselectedRatio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(4.5);

        const defaultDot = compositeOver(color, CREAM, SCATTER_MOBILE_DEFAULT_OPACITY);
        const defaultRatio = contrastRatio("#FFFBEB", defaultDot);
        expect(
          defaultRatio,
          `Mobile default text #FFFBEB on ${category} @ ${SCATTER_MOBILE_DEFAULT_OPACITY} (${defaultDot}) = ${defaultRatio.toFixed(2)}:1`
        ).toBeGreaterThanOrEqual(4.5);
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

  describe("globals.css contrast tokens", () => {
    it("reads --cream, --cream-dark, --chart-grid, --amber, and --amber-text from globals.css", () => {
      expect(CREAM).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(CREAM_DARK).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(cssTokens["--chart-grid"]).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(cssTokens["--amber"]).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(cssTokens["--amber-text"]).toMatch(/^#[0-9a-fA-F]{6}$/);
    });

    it("meets >= 3:1 non-text contrast for --chart-grid on both --cream and --cream-dark", () => {
      const chartGrid = cssTokens["--chart-grid"];
      expect(contrastRatio(chartGrid, CREAM)).toBeGreaterThanOrEqual(3.0);
      expect(contrastRatio(chartGrid, CREAM_DARK)).toBeGreaterThanOrEqual(3.0);
    });

    it("meets >= 4.5:1 text contrast for --amber-text on bg-amber/10 over --cream and --cream-dark", () => {
      const amber = cssTokens["--amber"];
      const amberText = cssTokens["--amber-text"];
      const badgeOnCream = compositeOver(amber, CREAM, 0.1);
      const badgeOnCreamDark = compositeOver(amber, CREAM_DARK, 0.1);
      expect(contrastRatio(amberText, badgeOnCream)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(amberText, badgeOnCreamDark)).toBeGreaterThanOrEqual(4.5);
    });

    it("meets >= 4.5:1 text contrast for dark-theme --amber-text on bg-amber/10 over dark --cream and --cream-dark", () => {
      const darkCream = darkCssTokens["--cream"];
      const darkCreamDark = darkCssTokens["--cream-dark"];
      const darkAmber = darkCssTokens["--amber"];
      const darkAmberText = darkCssTokens["--amber-text"];

      expect(darkCream).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(darkCreamDark).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(darkAmber).toMatch(/^#[0-9a-fA-F]{6}$/);
      expect(darkAmberText).toMatch(/^#[0-9a-fA-F]{6}$/);

      const badgeOnDarkCream = compositeOver(darkAmber, darkCream, 0.1);
      const badgeOnDarkCreamDark = compositeOver(darkAmber, darkCreamDark, 0.1);
      expect(contrastRatio(darkAmberText, badgeOnDarkCream)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(darkAmberText, badgeOnDarkCreamDark)).toBeGreaterThanOrEqual(4.5);
    });
  });
});
