import type { Page } from "@playwright/test";
import { CONFIRM_PAUSE_BUTTON, PAUSE_PATH, RESUME_BUTTON } from "./constants";

export async function openPausePage(page: Page): Promise<void> {
  await page.goto(PAUSE_PATH);
}

export async function confirmPause(page: Page): Promise<void> {
  await page.getByRole("button", { name: CONFIRM_PAUSE_BUTTON, exact: true }).click();
}

/** Resume is a form post that redirects to the dashboard; no URL is asserted here. */
export async function resumeSubscription(page: Page): Promise<void> {
  await page.getByRole("button", { name: RESUME_BUTTON, exact: true }).click();
}
