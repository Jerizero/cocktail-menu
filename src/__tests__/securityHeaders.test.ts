import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, it, expect, vi } from "vitest";
import nextConfig from "../../next.config";

vi.mock("next/font/google", () => ({
  Playfair_Display: () => ({ variable: "--font-playfair" }),
  Inter: () => ({ variable: "--font-inter" }),
}));

interface VercelHeader {
  key: string;
  value: string;
}

interface VercelHeaderRule {
  source: string;
  headers: VercelHeader[];
}

interface VercelConfig {
  headers: VercelHeaderRule[];
}

describe("Vercel security headers configuration", () => {
  const vercelConfigPath = resolve(process.cwd(), "vercel.json");
  const config: VercelConfig = JSON.parse(
    readFileSync(vercelConfigPath, "utf-8")
  );

  it("defines a catch-all header rule for /(.*)", () => {
    expect(Array.isArray(config.headers)).toBe(true);
    const catchAllRule = config.headers.find((rule) => rule.source === "/(.*)");
    expect(catchAllRule).toBeDefined();
  });

  it("sets all five required HTTP security headers", () => {
    const catchAllRule = config.headers.find((rule) => rule.source === "/(.*)");
    const headerMap = new Map(
      (catchAllRule?.headers ?? []).map((h) => [h.key, h.value])
    );

    expect(headerMap.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headerMap.get("X-Frame-Options")).toBe("DENY");
    expect(headerMap.get("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin"
    );

    const permissionsPolicy = headerMap.get("Permissions-Policy");
    expect(permissionsPolicy).toBeDefined();
    expect(permissionsPolicy).toContain("camera=()");
    expect(permissionsPolicy).toContain("microphone=()");
    expect(permissionsPolicy).toContain("geolocation=()");

    const csp = headerMap.get("Content-Security-Policy");
    expect(csp).toBeDefined();
    const directives = new Map(
      (csp ?? "")
        .split(";")
        .map((d) => d.trim())
        .filter(Boolean)
        .map((d) => {
          const [name, ...rest] = d.split(/\s+/);
          return [name, rest.join(" ")];
        })
    );

    expect(directives.get("default-src")).toBe("'self'");
    expect(directives.get("script-src")).toBe("'self' 'unsafe-inline'");
    expect(directives.get("style-src")).toBe("'self' 'unsafe-inline'");
    expect(directives.get("img-src")).toBe("'self' data:");
    expect(directives.get("font-src")).toBe("'self'");
    expect(directives.get("connect-src")).toBe("'self'");
    expect(directives.get("object-src")).toBe("'none'");
    expect(directives.get("base-uri")).toBe("'self'");
    expect(directives.get("form-action")).toBe("'self'");
    expect(directives.get("frame-ancestors")).toBe("'none'");
  });

  it("preserves static export in next.config.ts", () => {
    expect(nextConfig.output).toBe("export");
  });

  it("exports strict-origin-when-cross-origin referrer metadata in layout.tsx", async () => {
    const { metadata } = await import("@/app/layout");
    expect(metadata.referrer).toBe("strict-origin-when-cross-origin");
  });
});
