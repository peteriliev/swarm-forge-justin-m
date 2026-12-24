import { expect, type Page } from "@playwright/test";
import { EDIT_PATH, SAVE_CHANGES_BUTTON } from "./constants";
import { cartonsLabel } from "./mix";

export async function openEditPage(page: Page): Promise<void> {
  await page.goto(EDIT_PATH);
}

export async function saveOrderChanges(page: Page): Promise<void> {
  await page.getByRole("button", { name: SAVE_CHANGES_BUTTON, exact: true }).click();
}

export async function expectTypeChecked(page: Page, type: string, checked: boolean): Promise<void> {
  const box = page.getByRole("checkbox", { name: type, exact: true });
  await (checked ? expect(box).toBeChecked() : expect(box).not.toBeChecked());
}

export async function expectCartonsValue(
  page: Page,
  flavour: string,
  value: string,
): Promise<void> {
  await expect(page.getByLabel(cartonsLabel(flavour), { exact: true })).toHaveValue(value);
}

export async function expectEditStep(page: Page, step: string): Promise<void> {
  await expect(page).toHaveURL(new RegExp(`/edit/${step}/?(?:\\?.*)?$`));
}
