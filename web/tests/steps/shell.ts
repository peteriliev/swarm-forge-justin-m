import { expect, type Page } from "@playwright/test";

export const MAIN_ID = "main";
export const MAX_DIFF_PIXEL_RATIO = 0.01;
export const VIEWPORT_WIDTHS = { desktop: 1280, mobile: 390 } as const;
const VIEWPORT_HEIGHT = 800;

export type ViewportName = keyof typeof VIEWPORT_WIDTHS;

export function isViewportName(name: string): name is ViewportName {
  return name in VIEWPORT_WIDTHS;
}

export async function expectOneMain(page: Page): Promise<void> {
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.locator(`main#${MAIN_ID}`)).toHaveCount(1);
}

export async function expectFirstFocusIsLink(page: Page, name: string): Promise<void> {
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name, exact: true })).toBeFocused();
}

export async function expectLinkTargetsMain(page: Page, name: string): Promise<void> {
  const link = page.getByRole("link", { name, exact: true });
  await expect(link).toHaveAttribute("href", `#${MAIN_ID}`);
}

export async function expectBaseline(page: Page, name: string, size: string): Promise<void> {
  if (!isViewportName(size)) {
    throw new Error(`Unknown viewport "${size}"`);
  }
  await page.setViewportSize({ width: VIEWPORT_WIDTHS[size], height: VIEWPORT_HEIGHT });
  await expect(page).toHaveScreenshot(`${name}-${size}.png`, {
    fullPage: true,
    animations: "disabled",
    caret: "hide",
    maxDiffPixelRatio: MAX_DIFF_PIXEL_RATIO,
  });
}
