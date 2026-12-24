import { expect } from "@playwright/test";
import { OBSERVE_DELIVERED_SNAPSHOT, OBSERVE_ORDERS, OBSERVE_OUTBOX } from "./constants";
import { expectEventAccepted, expectEventRefused } from "./delivery";
import { Step, Then } from "./fixtures";
import { observeField } from "./observe";

// Generic steps: the feature uses them after a When as well as after a Then.
Step("the delivery event {string} is sent", async ({ page }, event: string) => {
  await expectEventAccepted(page, event);
});

Step("the delivery event {string} is refused", async ({ page }, event: string) => {
  await expectEventRefused(page, event);
});

Then("the stored orders are {string}", async ({ page }, orders: string) => {
  expect(await observeField(page, OBSERVE_ORDERS)).toBe(orders);
});

Then("the delivered order keeps the price snapshot total {string}", async ({ page }, pence: string) => {
  expect(await observeField(page, OBSERVE_DELIVERED_SNAPSHOT)).toBe(pence);
});

Then("the outbox does not include {string}", async ({ page }, eventName: string) => {
  expect(await observeField(page, OBSERVE_OUTBOX)).not.toContain(eventName);
});
