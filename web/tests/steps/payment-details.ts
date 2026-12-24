import type { Page } from "@playwright/test";
import {
  BILLING_DETAILS_PATH,
  PAYMENT_DETAILS_PATH,
  REMOVE_PAYMENT_BUTTON,
  SAVE_BILLING_BUTTON,
  SAVE_PAYMENT_BUTTON,
} from "./constants";

export async function openChangePaymentPage(page: Page): Promise<void> {
  await page.goto(PAYMENT_DETAILS_PATH);
}

export async function openChangeBillingPage(page: Page): Promise<void> {
  await page.goto(BILLING_DETAILS_PATH);
}

export async function choosePaymentMethod(page: Page, method: string): Promise<void> {
  await page.getByRole("radio", { name: method, exact: true }).check();
}

export async function clickButton(page: Page, name: string): Promise<void> {
  await page.getByRole("button", { name, exact: true }).click();
}

export async function savePaymentMethod(page: Page): Promise<void> {
  await clickButton(page, SAVE_PAYMENT_BUTTON);
}

export async function removePaymentMethod(page: Page): Promise<void> {
  await clickButton(page, REMOVE_PAYMENT_BUTTON);
}

export async function saveBillingAddress(page: Page): Promise<void> {
  await clickButton(page, SAVE_BILLING_BUTTON);
}
