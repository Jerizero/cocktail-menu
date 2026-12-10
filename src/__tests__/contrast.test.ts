import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";

const GLOBALS_CSS_PATH = resolve(__dirname, "../app/globals.css");
const WCAG_AA_NORMAL_TEXT = 4.5;

function parseRootHexTokens(css: string): Record<string, string> {
  const rootMatch = css.match(/:root\s*\{([\s\S]*?)\}/);
  if (!rootMatch) {
    throw new Error("Could not find :root block in src/app/globals.css");
  }

  const tokens: Record<string, string> = {};
  const tokenRegex = /(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;/g;
  for (const match of rootMatch[1].matchAll(tokenRegex)) {
    tokens[match[1]] = match[2];
  }
  return tokens;
}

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
    const srgb = channel / 255;
    return srgb <= 0.03928
      ? srgb / 12.92
      : Math.pow((srgb + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(foregroundHex: string, backgroundHex: string): number {
  const l1 = relativeLuminance(foregroundHex);
  const l2 = relativeLuminance(backgroundHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("globals.css WCAG 2.1 AA text token contrast", () => {
  const css = readFileSync(GLOBALS_CSS_PATH, "utf-8");
  const tokens = parseRootHexTokens(css);

  const textTokens = ["--text-primary", "--text-secondary", "--text-muted"] as const;
  const surfaceTokens = ["--cream", "--cream-dark"] as const;

  for (const textToken of textTokens) {
    for (const surfaceToken of surfaceTokens) {
      it(`${textToken} meets >= ${WCAG_AA_NORMAL_TEXT}:1 contrast on ${surfaceToken}`, () => {
        const fg = tokens[textToken];
        const bg = tokens[surfaceToken];
        expect(fg, `Missing ${textToken} in :root`).toBeDefined();
        expect(bg, `Missing ${surfaceToken} in :root`).toBeDefined();

        const ratio = contrastRatio(fg, bg);
        expect(ratio).toBeGreaterThanOrEqual(WCAG_AA_NORMAL_TEXT);
      });
    }
  }

  it("preserves typographic hierarchy (--text-muted lighter than --text-secondary)", () => {
    expect(relativeLuminance(tokens["--text-muted"])).toBeGreaterThan(
      relativeLuminance(tokens["--text-secondary"])
    );
    expect(relativeLuminance(tokens["--text-secondary"])).toBeGreaterThan(
      relativeLuminance(tokens["--text-primary"])
    );
  });
});
