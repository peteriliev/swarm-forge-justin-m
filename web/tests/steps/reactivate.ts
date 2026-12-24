import { expect, type Page } from "@playwright/test";
import { DETAILS_URL, PAYMENT_URL, REACTIVATE_PATH, REVIEW_URL } from "./constants";
import { clickContinue, fillCard, fillDelivery } from "./journey";
import type { EnteredDetails } from "./fixtures";

export async function openReactivatePage(page: Page): Promise<void> {
  await page.goto(REACTIVATE_PATH);
}

/** Starts on the start-date step, so the first Continue opens checkout details. */
export async function reachReviewWithExampleDetails(
  page: Page,
  entered: EnteredDetails,
): Promise<void> {
  await clickContinue(page);
  await expect(page).toHaveURL(DETAILS_URL);
  await fillDelivery(page, entered);
  await clickContinue(page);
  await expect(page).toHaveURL(PAYMENT_URL);
  await fillCard(page, entered);
  await clickContinue(page);
  await expect(page).toHaveURL(REVIEW_URL);
}
