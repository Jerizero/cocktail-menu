import { describe, it, expect } from "vitest";
import { SPIRIT_COLORS } from "@/lib/colors";

const relativeLuminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrastRatio = (a: string, b: string): number => {
  const [l1, l2] = [relativeLuminance(a), relativeLuminance(b)];
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

describe("SPIRIT_COLORS", () => {
  it("assigns a unique hex color to every spirit", () => {
    const values = Object.values(SPIRIT_COLORS).map((hex) => hex.toLowerCase());
    expect(new Set(values).size).toBe(values.length);
  });

  it("meets WCAG >= 3:1 non-text contrast on light surfaces for every spirit", () => {
    for (const [spirit, hex] of Object.entries(SPIRIT_COLORS)) {
      expect(contrastRatio(hex, "#FDFCFA"), `${spirit} on #FDFCFA`).toBeGreaterThanOrEqual(3);
      expect(contrastRatio(hex, "#F5F0E8"), `${spirit} on #F5F0E8`).toBeGreaterThanOrEqual(3);
    }
  });
});
