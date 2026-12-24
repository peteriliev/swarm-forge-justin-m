import { expect } from "@playwright/test";
import {
  CAPTURE_PATH,
  CATALOGUE_PATH,
  OBSERVE_LAST_CAPTURED,
  OBSERVE_SHIPMENT_EVENTS,
} from "./constants";
import { Step, Then } from "./fixtures";
import { observeField } from "./observe";
import { postSeam } from "./seams";

// Generic steps: the feature uses them after a When as well as in Given position.
Step("the payment is primed to {string}", async ({ page }, mode: string) => {
  await postSeam(page, CAPTURE_PATH, { mode });
});

Step(
  "the catalogue price of {string} is {string} RSP and {string} commitment",
  async ({ page }, sku: string, rspPence: string, commitmentPence: string) => {
    await postSeam(page, CATALOGUE_PATH, { sku, rspPence, commitmentPence });
  },
);

Then("the last captured amount is {string}", async ({ page }, pence: string) => {
  expect(await observeField(page, OBSERVE_LAST_CAPTURED)).toBe(pence);
});

Then("the shipment event count is {string}", async ({ page }, count: string) => {
  expect(await observeField(page, OBSERVE_SHIPMENT_EVENTS)).toBe(count);
});
