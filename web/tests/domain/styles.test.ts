import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { links } from "../../app/root";

const css = readFileSync("app/styles/app.css", "utf8");
const buttonCss = readFileSync("app/ui/button.module.css", "utf8");

const TOKENS = [
  "--ink: #2b2b33",
  "--ink-muted: #6e6e76",
  "--surface: #ffffff",
  "--surface-muted: #f4f4f4",
  "--border: #dcdcdc",
  "--success: #7cb342",
  "--warning: #e8a33d",
  "--danger: #e05252",
  "--space-1: 4px",
  "--space-2: 8px",
  "--space-3: 12px",
  "--space-4: 16px",
  "--space-5: 24px",
  "--space-6: 32px",
  "--space-7: 48px",
  "--radius: 2px",
];

describe("global styles", () => {
  it.each(TOKENS)("defines %s", (token) => {
    expect(css).toContain(token);
  });

  it.each(["amber", "yellow", "turquoise", "auburn"])("defines the %s flavour swatch", (flavour) => {
    expect(css).toMatch(new RegExp(`--flavour-${flavour}: #[0-9a-f]{6}`));
  });

  it("uses the system font stack", () => {
    expect(css).toContain("font-family: system-ui");
  });

  it("is loaded through the links export as a stylesheet", () => {
    const found = links();
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ rel: "stylesheet", href: expect.any(String) });
  });
});

describe("button styles", () => {
  it("is a full-width charcoal button", () => {
    expect(buttonCss).toContain("width: 100%");
    expect(buttonCss).toContain("background: var(--ink)");
  });

  it("is uppercase with 0.15em letter-spacing", () => {
    expect(buttonCss).toContain("text-transform: uppercase");
    expect(buttonCss).toContain("letter-spacing: 0.15em");
  });
});
