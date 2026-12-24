import { expect, type Page } from "@playwright/test";
import {
  CARTONS_LABEL_SUFFIX,
  ITEMS_STEP_CONTINUES,
  LANDING_PATH,
  PRODUCT_TYPES,
  SETUP_LINK,
  TYPE_PATH,
} from "./constants";
import { enterLabeled } from "./fields";
import { clickContinue } from "./journey";

export function cartonsLabel(flavour: string): string {
  return `${flavour}${CARTONS_LABEL_SUFFIX}`;
}

export async function setCartons(page: Page, flavour: string, quantity: string): Promise<void> {
  await enterLabeled(page, cartonsLabel(flavour), quantity);
}

export async function openTypeStep(page: Page): Promise<void> {
  await page.goto(TYPE_PATH);
}

export async function selectProductType(page: Page, type: string, selected: boolean): Promise<void> {
  const box = page.getByRole("checkbox", { name: type, exact: true });
  await (selected ? box.check() : box.uncheck());
}

export async function openItemsStep(page: Page, typeList: string): Promise<void> {
  const wanted = typeList.split(",").map((type) => type.trim());
  await page.goto(LANDING_PATH);
  await page.getByRole("link", { name: SETUP_LINK, exact: true }).click();
  for (const type of PRODUCT_TYPES) {
    await selectProductType(page, type, wanted.includes(type));
  }
  // Type step, then frequency step, lead to items.
  for (let step = 0; step < ITEMS_STEP_CONTINUES; step += 1) {
    await clickContinue(page);
  }
  await expectStep(page, "items");
}

export async function expectStep(page: Page, step: string): Promise<void> {
  await expect(page).toHaveURL(new RegExp(`/configure/${step}/?(?:\\?.*)?$`));
}

export async function expectSelectable(
  page: Page,
  flavour: string,
  selectable: boolean,
): Promise<void> {
  const field = page.getByLabel(cartonsLabel(flavour), { exact: true });
  await (selectable ? expect(field).toBeEnabled() : expect(field).toBeDisabled());
}
