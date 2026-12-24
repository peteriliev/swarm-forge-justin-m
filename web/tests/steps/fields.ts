import type { Page } from "@playwright/test";
import { SELECT_TAG } from "./constants";
import type { EnteredDetails, EnteredField } from "./fixtures";

export async function enterLabeled(page: Page, label: string, value: string): Promise<void> {
  const control = page.getByLabel(label, { exact: true });
  const tagName = await control.evaluate((element) => element.tagName);
  if (tagName === SELECT_TAG) {
    await control.selectOption(value);
    return;
  }
  await control.fill(value);
}

export async function enterTracked(
  page: Page,
  entered: EnteredDetails,
  field: EnteredField,
  label: string,
  value: string,
): Promise<void> {
  entered[field] = value;
  await enterLabeled(page, label, value);
}
