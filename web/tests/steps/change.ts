import { expect, type Page } from "@playwright/test";
import { CHANGE_PATH, LABEL_REGULAR_START_DATE, SAVE_SCHEDULE_BUTTON } from "./constants";
import { enterLabeled } from "./fields";

export async function openChangePage(page: Page): Promise<void> {
  await page.goto(CHANGE_PATH);
}

export async function enterRegularStart(page: Page, value: string): Promise<void> {
  await enterLabeled(page, LABEL_REGULAR_START_DATE, value);
}

export async function saveSchedule(page: Page): Promise<void> {
  await page.getByRole("button", { name: SAVE_SCHEDULE_BUTTON, exact: true }).click();
}

export async function expectRegularStart(page: Page, value: string): Promise<void> {
  await expect(page.getByLabel(LABEL_REGULAR_START_DATE, { exact: true })).toHaveValue(value);
}

export async function expectChangeStep(page: Page, step: string): Promise<void> {
  await expect(page).toHaveURL(new RegExp(`/change/${step}/?(?:\\?.*)?$`));
}
