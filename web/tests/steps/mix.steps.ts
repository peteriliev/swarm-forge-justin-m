import { expect } from "@playwright/test";
import {
  DRAFT_QUANTITY_LABEL_PREFIX,
  FLAVOUR_SKUS,
  STOCK_PATH,
  UPDATE_ESTIMATE_BUTTON,
} from "./constants";
import { Step, Then, When } from "./fixtures";
import {
  expectSelectable,
  expectStep,
  openItemsStep,
  openTypeStep,
  selectProductType,
  setCartons,
} from "./mix";
import { observeField } from "./observe";
import { postSeam } from "./seams";

// Generic step: the feature changes stock after a When as well as in Given position.
Step("the stock of {string} is {string}", async ({ page }, flavour: string, onHand: string) => {
  const sku = FLAVOUR_SKUS[flavour];
  expect(sku, `unknown flavour "${flavour}"`).toBeDefined();
  await postSeam(page, STOCK_PATH, { sku: sku ?? "", onHand });
});

When("I open the type step", async ({ page }) => {
  await openTypeStep(page);
});

When("I open the items step with product types {string}", async ({ page }, types: string) => {
  await openItemsStep(page, types);
});

When("I select the product type {string}", async ({ page }, type: string) => {
  await selectProductType(page, type, true);
});

When("I deselect the product type {string}", async ({ page }, type: string) => {
  await selectProductType(page, type, false);
});

When("I set {string} cartons to {string}", async ({ page }, flavour: string, quantity: string) => {
  await setCartons(page, flavour, quantity);
});

When("I update the estimate", async ({ page }) => {
  await page.getByRole("button", { name: UPDATE_ESTIMATE_BUTTON, exact: true }).click();
});

Then("{string} is selectable", async ({ page }, flavour: string) => {
  await expectSelectable(page, flavour, true);
});

Then("{string} is not selectable", async ({ page }, flavour: string) => {
  await expectSelectable(page, flavour, false);
});

Then("I am still on the {string} step", async ({ page }, step: string) => {
  await expectStep(page, step);
});

Then("the draft quantity of {string} is {string}", async ({ page }, flavour: string, qty: string) => {
  expect(await observeField(page, `${DRAFT_QUANTITY_LABEL_PREFIX}${flavour}`)).toBe(qty);
});
