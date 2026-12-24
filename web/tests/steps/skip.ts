import type { Page } from "@playwright/test";
import { CONFIRM_SKIP_BUTTON, SKIP_PATH } from "./constants";

export async function openSkipPage(page: Page): Promise<void> {
  await page.goto(SKIP_PATH);
}

/** Picks the radio whose label starts with the length, so "1 month" never picks "2 months". */
export async function chooseSkipLength(page: Page, length: string): Promise<void> {
  const escaped = length.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await page.getByRole("radio", { name: new RegExp(`^${escaped},`) }).check();
}

export async function confirmSkip(page: Page): Promise<void> {
  await page.getByRole("button", { name: CONFIRM_SKIP_BUTTON, exact: true }).click();
}
