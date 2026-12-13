import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { WatercolorBlob } from "@/components/ui/WatercolorBlob";

const mockMatchMedia = (matches: boolean) => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

describe("WatercolorBlob", () => {
  beforeEach(() => {
    mockMatchMedia(false);
  });

  it("defaults to 400x400 wrapper classes when both size and sizing classes are omitted", () => {
    const { container } = render(<WatercolorBlob color="#A94E0F" />);

    const wrapper = container.firstElementChild as HTMLElement;
    const svg = container.querySelector("svg");

    expect(wrapper).toBeInTheDocument();
    expect(wrapper).toHaveClass("absolute", "pointer-events-none", "w-[400px]", "h-[400px]");
    expect(wrapper.style.width).toBe("");
    expect(wrapper.style.height).toBe("");

    expect(svg).toBeInTheDocument();
    expect(svg).toHaveClass("w-full", "h-full");
    expect(svg).not.toHaveAttribute("width");
    expect(svg).not.toHaveAttribute("height");
  });

  it("renders responsive SVG sizing without default 400px classes when sizing classes are passed", () => {
    const { container } = render(
      <WatercolorBlob
        color="#A94E0F"
        className="w-[250px] h-[250px] sm:w-[400px] sm:h-[400px]"
      />
    );

    const wrapper = container.firstElementChild as HTMLElement;
    const svg = container.querySelector("svg");

    expect(wrapper).toBeInTheDocument();
    expect(wrapper).toHaveAttribute("aria-hidden", "true");
    expect(wrapper).toHaveClass("absolute", "pointer-events-none", "w-[250px]", "h-[250px]");
    expect(wrapper).not.toHaveClass("w-[400px]", "h-[400px]");
    expect(wrapper.style.width).toBe("");
    expect(wrapper.style.height).toBe("");

    expect(svg).toBeInTheDocument();
    expect(svg).toHaveClass("w-full", "h-full");
    expect(svg).not.toHaveAttribute("width");
    expect(svg).not.toHaveAttribute("height");
  });

  it("sets inline width and height on the wrapper when size is provided", () => {
    const { container } = render(
      <WatercolorBlob color="#1E5F32" className="top-[2%] right-[5%]" size={300} variant={1} />
    );

    const wrapper = container.firstElementChild as HTMLElement;
    const svg = container.querySelector("svg");

    expect(wrapper.style.width).toBe("300px");
    expect(wrapper.style.height).toBe("300px");
    expect(wrapper).not.toHaveClass("w-[400px]", "h-[400px]");

    expect(svg).toBeInTheDocument();
    expect(svg).toHaveClass("w-full", "h-full");
    expect(svg).not.toHaveAttribute("width");
    expect(svg).not.toHaveAttribute("height");
  });

  it("omits parallax transform when prefers-reduced-motion is enabled", () => {
    mockMatchMedia(true);

    const { container } = render(<WatercolorBlob color="#C93038" size={200} variant={2} />);
    const wrapper = container.firstElementChild as HTMLElement;

    expect(wrapper.style.transform).not.toMatch(/translate/i);
    expect(["", "none"]).toContain(wrapper.style.transform);
  });
});
