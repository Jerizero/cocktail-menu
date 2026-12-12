import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { SectionDivider } from "@/components/ui/SectionDivider";
import { WatercolorBlob } from "@/components/ui/WatercolorBlob";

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

describe("WatercolorBlob", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }))
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("uses fallback pixel size when no sizing utility class is provided", () => {
    const { container } = render(<WatercolorBlob color="#A94E0F" size={240} />);
    const wrapper = container.firstElementChild as HTMLElement;
    const svg = container.querySelector("svg");

    expect(wrapper.style.width).toBe("240px");
    expect(wrapper.style.height).toBe("240px");
    expect(svg?.getAttribute("class")).toContain("w-full");
    expect(svg?.getAttribute("class")).toContain("h-full");
    expect(svg?.getAttribute("width")).toBeNull();
    expect(svg?.getAttribute("height")).toBeNull();
  });

  it("defers sizing to Tailwind width/height utility classes when provided", () => {
    const { container } = render(
      <WatercolorBlob color="#1E5F32" size={400} className="w-36 h-36 md:w-72 md:h-72" />
    );
    const wrapper = container.firstElementChild as HTMLElement;

    expect(wrapper.style.width).toBe("");
    expect(wrapper.style.height).toBe("");
    expect(wrapper.className).toContain("w-36");
  });
});
