import { describe, it, expect } from "vitest";
import { SPIRIT_COLORS } from "@/lib/colors";

const relativeLuminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5]
    .map((offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255)
    .map((channel) =>
      channel <= 0.03928
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4
    );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrastRatio = (hexA: string, hexB: string): number => {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

describe("SPIRIT_COLORS", () => {
  it("assigns a unique hex color to every spirit", () => {
    const entries = Object.entries(SPIRIT_COLORS);
    const normalized = entries.map(([, hex]) => hex.toLowerCase());
    expect(new Set(normalized).size).toBe(entries.length);
  });

  it("meets WCAG >= 3:1 non-text contrast on light surfaces for every spirit", () => {
    for (const [spirit, hex] of Object.entries(SPIRIT_COLORS)) {
      expect(
        contrastRatio(hex, "#FDFCFA"),
        `${spirit} (${hex}) contrast on #FDFCFA`
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrastRatio(hex, "#F5F0E8"),
        `${spirit} (${hex}) contrast on #F5F0E8`
      ).toBeGreaterThanOrEqual(3);
    }
  });
});
