import { expect } from "@playwright/test";
import {
  OBSERVE_ADDRESS_COPIED,
  OBSERVE_OPEN_ORDER_STATUS,
  OBSERVE_STANDARD_QUANTITY_PREFIX,
  OBSERVE_TRUE,
} from "./constants";
import { Given, Then } from "./fixtures";
import { placeBiweeklySubscription } from "./lock";
import { observeField } from "./observe";

Given("I have an active subscription every 2 weeks", async ({ page, entered }) => {
  await placeBiweeklySubscription(page, entered);
});

Then("the open order status is {string}", async ({ page }, status: string) => {
  expect(await observeField(page, OBSERVE_OPEN_ORDER_STATUS)).toBe(status);
});

Then(
  "the stored standard order quantity of {string} is {string}",
  async ({ page }, flavour: string, quantity: string) => {
    const label = `${OBSERVE_STANDARD_QUANTITY_PREFIX}${flavour}`;
    expect(await observeField(page, label)).toBe(quantity);
  },
);

Then("the locked order address is a copy of the delivery details", async ({ page }) => {
  expect(await observeField(page, OBSERVE_ADDRESS_COPIED)).toBe(OBSERVE_TRUE);
});
