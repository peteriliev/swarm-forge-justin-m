import type { Page } from "@playwright/test";
import { FREQUENCY_PATH, LANDING_PATH, SETUP_LINK } from "./constants";
import { clickContinue } from "./journey";
import { expectStep } from "./mix";

export async function openFrequencyStep(page: Page): Promise<void> {
  await page.goto(FREQUENCY_PATH);
}

export async function chooseFrequency(page: Page, frequency: string): Promise<void> {
  // The label may carry a carton-range hint, so the name is not matched exactly.
  await page.getByRole("radio", { name: frequency }).check();
}

export async function openItemsStepWithFrequency(page: Page, frequency: string): Promise<void> {
  await page.goto(LANDING_PATH);
  await page.getByRole("link", { name: SETUP_LINK, exact: true }).click();
  await clickContinue(page);
  await chooseFrequency(page, frequency);
  await clickContinue(page);
  await expectStep(page, "items");
}
