import { expect, type Page } from "@playwright/test";
import {
  CONFIGURE_CONTINUES,
  CONTINUE_BUTTON,
  DATE_PATH,
  DETAILS_URL,
  EXAMPLE_ADDRESS_LINE_1,
  EXAMPLE_CARD_NUMBER,
  EXAMPLE_CITY,
  EXAMPLE_EXPIRY_MONTH,
  EXAMPLE_EXPIRY_YEAR,
  EXAMPLE_FULL_NAME,
  EXAMPLE_PHONE,
  EXAMPLE_POSTCODE,
  LABEL_ADDRESS_LINE_1,
  LABEL_CARD_NUMBER,
  LABEL_CITY,
  LABEL_EXPIRY_MONTH,
  LABEL_EXPIRY_YEAR,
  LABEL_FULL_NAME,
  LABEL_PHONE,
  LABEL_POSTCODE,
  LANDING_PATH,
  MARKETING_LABEL,
  ORDER_CONFIRMED,
  PAYMENT_URL,
  PLACE_ORDER_BUTTON,
  REVIEW_URL,
  SETUP_LINK,
  TERMS_LABEL_PREFIX,
  TERMS_VERSION,
} from "./constants";
import { enterLabeled, enterTracked } from "./fields";
import type { EnteredDetails } from "./fixtures";

export async function clickContinue(page: Page): Promise<void> {
  await page.getByRole("button", { name: CONTINUE_BUTTON, exact: true }).click();
}

export async function reachCheckoutDetails(page: Page): Promise<void> {
  await page.goto(LANDING_PATH);
  await page.getByRole("link", { name: SETUP_LINK, exact: true }).click();
  // Four continues: type, frequency, items, then the offered start date.
  await clickContinueTimes(page, CONFIGURE_CONTINUES);
  await expect(page).toHaveURL(DETAILS_URL);
}

export async function reachPayment(page: Page, entered: EnteredDetails): Promise<void> {
  await reachCheckoutDetails(page);
  await fillDelivery(page, entered);
  await clickContinue(page);
  await expect(page).toHaveURL(PAYMENT_URL);
}

export async function reachReviewUnchecked(page: Page, entered: EnteredDetails): Promise<void> {
  await reachPayment(page, entered);
  await fillCard(page, entered);
  await clickContinue(page);
  await expect(page).toHaveURL(REVIEW_URL);
  const marketing = page.getByRole("checkbox", { name: MARKETING_LABEL, exact: true });
  await expect(marketing).not.toBeChecked();
}

export async function openStartDate(page: Page): Promise<void> {
  await page.goto(DATE_PATH);
}

/** Completes CPD-01 checkout for Amber ×2 and leaves the confirmation page open. */
export async function placeAmberSubscription(page: Page, entered: EnteredDetails): Promise<void> {
  await reachReviewUnchecked(page, entered);
  const terms = `${TERMS_LABEL_PREFIX}${TERMS_VERSION}`;
  await page.getByRole("checkbox", { name: terms, exact: true }).check();
  await page.getByRole("button", { name: PLACE_ORDER_BUTTON, exact: true }).click();
  await expect(page.locator("body")).toContainText(ORDER_CONFIRMED);
}

export async function fillDelivery(page: Page, entered: EnteredDetails): Promise<void> {
  await enterTracked(page, entered, "fullName", LABEL_FULL_NAME, EXAMPLE_FULL_NAME);
  await enterTracked(page, entered, "phone", LABEL_PHONE, EXAMPLE_PHONE);
  await enterLabeled(page, LABEL_ADDRESS_LINE_1, EXAMPLE_ADDRESS_LINE_1);
  await enterLabeled(page, LABEL_CITY, EXAMPLE_CITY);
  await enterTracked(page, entered, "postcode", LABEL_POSTCODE, EXAMPLE_POSTCODE);
}

export async function fillCard(page: Page, entered: EnteredDetails): Promise<void> {
  await enterTracked(page, entered, "cardNumber", LABEL_CARD_NUMBER, EXAMPLE_CARD_NUMBER);
  await enterLabeled(page, LABEL_EXPIRY_MONTH, EXAMPLE_EXPIRY_MONTH);
  await enterLabeled(page, LABEL_EXPIRY_YEAR, EXAMPLE_EXPIRY_YEAR);
}

async function clickContinueTimes(page: Page, times: number): Promise<void> {
  for (let step = 0; step < times; step += 1) {
    await clickContinue(page);
  }
}
