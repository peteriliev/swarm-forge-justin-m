import { expect, type Page } from "@playwright/test";
import {
  CHANGE_DETAILS_PATH,
  FIND_ADDRESS_BUTTON,
  LABEL_COUNTRY,
  SAVE_DETAILS_BUTTON,
} from "./constants";
import { enterLabeled } from "./fields";

export async function openChangeDetailsPage(page: Page): Promise<void> {
  await page.goto(CHANGE_DETAILS_PATH);
}

export async function enterCountry(page: Page, value: string): Promise<void> {
  await enterLabeled(page, LABEL_COUNTRY, value);
}

export async function lookUpPostcode(page: Page): Promise<void> {
  await page.getByRole("button", { name: FIND_ADDRESS_BUTTON, exact: true }).click();
}

export async function saveDetails(page: Page): Promise<void> {
  await page.getByRole("button", { name: SAVE_DETAILS_BUTTON, exact: true }).click();
}

export async function expectFieldValue(page: Page, label: string, value: string): Promise<void> {
  await expect(page.getByLabel(label, { exact: true })).toHaveValue(value);
}
