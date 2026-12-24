import { expect, type Page } from "@playwright/test";
import {
  DETAILS_URL,
  FREQUENCY_BIWEEKLY,
  ORDER_CONFIRMED,
  PLACE_ORDER_BUTTON,
  REVIEW_URL,
  TERMS_LABEL_PREFIX,
  TERMS_VERSION,
} from "./constants";
import type { EnteredDetails } from "./fixtures";
import { openItemsStepWithFrequency } from "./frequency";
import { clickContinue, fillCard, fillDelivery } from "./journey";

/** Completes checkout for Amber x2 every 2 weeks and leaves the confirmation page open. */
export async function placeBiweeklySubscription(
  page: Page,
  entered: EnteredDetails,
): Promise<void> {
  await openItemsStepWithFrequency(page, FREQUENCY_BIWEEKLY);
  // Items, then the offered start date, lead to checkout details.
  await clickContinue(page);
  await clickContinue(page);
  await expect(page).toHaveURL(DETAILS_URL);
  await fillDelivery(page, entered);
  await clickContinue(page);
  await fillCard(page, entered);
  await clickContinue(page);
  await expect(page).toHaveURL(REVIEW_URL);
  const terms = `${TERMS_LABEL_PREFIX}${TERMS_VERSION}`;
  await page.getByRole("checkbox", { name: terms, exact: true }).check();
  await page.getByRole("button", { name: PLACE_ORDER_BUTTON, exact: true }).click();
  await expect(page.locator("body")).toContainText(ORDER_CONFIRMED);
}
