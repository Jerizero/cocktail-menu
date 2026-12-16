import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { SectionDivider } from "@/components/ui/SectionDivider";

describe("SectionDivider", () => {
  afterEach(() => {
    cleanup();
  });

  it("assigns unique gradient and mask IDs across multiple instances", () => {
    const { container } = render(
      <>
        <SectionDivider variant={1} />
        <SectionDivider variant={1} />
        <SectionDivider variant={2} flip />
      </>
    );

    const gradients = Array.from(container.querySelectorAll("linearGradient"));
    const masks = Array.from(container.querySelectorAll("mask"));

    expect(gradients).toHaveLength(3);
    expect(masks).toHaveLength(3);

    const gradientIds = gradients.map((el) => el.getAttribute("id"));
    const maskIds = masks.map((el) => el.getAttribute("id"));

    expect(new Set(gradientIds).size).toBe(3);
    expect(new Set(maskIds).size).toBe(3);
    expect(gradientIds).not.toContain("divider-grad");

    const strokePaths = Array.from(container.querySelectorAll("svg > path"));
    const maskedRects = Array.from(container.querySelectorAll("svg > rect"));

    gradientIds.forEach((id, i) => {
      expect(strokePaths[i]?.getAttribute("stroke")).toBe(`url(#${id})`);
    });
    maskIds.forEach((id, i) => {
      expect(maskedRects[i]?.getAttribute("mask")).toBe(`url(#${id})`);
    });
  });
});
