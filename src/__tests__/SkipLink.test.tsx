import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import RootLayout from "@/app/layout";

vi.mock("next/font/google", () => ({
  Playfair_Display: () => ({ variable: "--font-playfair" }),
  Inter: () => ({ variable: "--font-inter" }),
}));

describe("Skip to main content link", () => {
  it("renders a focus-visible skip link targeting #main-content as the first element in body", () => {
    const html = renderToStaticMarkup(
      <RootLayout>
        <main id="main-content" tabIndex={-1}>
          Content
        </main>
      </RootLayout>
    );

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");
    const firstBodyChild = doc.body.firstElementChild;

    expect(firstBodyChild).not.toBeNull();
    expect(firstBodyChild?.tagName).toBe("A");
    expect(firstBodyChild?.getAttribute("href")).toBe("#main-content");
    expect(firstBodyChild?.textContent?.trim()).toBe("Skip to main content");
    expect(firstBodyChild?.className).toContain("sr-only");
    expect(firstBodyChild?.className).toContain("focus:not-sr-only");
  });
});
