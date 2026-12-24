import { expect } from "@playwright/test";
import {
  OBSERVE_LAST_CAPTURED_PAYMENT,
  OBSERVE_OPEN_ORDER_BILLING,
  OBSERVE_OPEN_ORDER_PAYMENT,
  OBSERVE_PROFILE_BILLING,
  OBSERVE_PROFILE_PAYMENT,
} from "./constants";
import { Step } from "./fixtures";
import { observeField } from "./observe";
import {
  choosePaymentMethod,
  openChangeBillingPage,
  openChangePaymentPage,
  removePaymentMethod,
  saveBillingAddress,
  savePaymentMethod,
} from "./payment-details";

// Generic steps: the feature chains them after a When as well as in Then position.
Step("I open the change payment page", async ({ page }) => {
  await openChangePaymentPage(page);
});

Step("I open the change billing page", async ({ page }) => {
  await openChangeBillingPage(page);
});

Step("I choose the payment method {string}", async ({ page }, method: string) => {
  await choosePaymentMethod(page, method);
});

Step("I save the payment method", async ({ page }) => {
  await savePaymentMethod(page);
});

Step("I remove the payment method", async ({ page }) => {
  await removePaymentMethod(page);
});

Step("I save the billing address", async ({ page }) => {
  await saveBillingAddress(page);
});

Step("the profile payment method is {string}", async ({ page }, value: string) => {
  expect(await observeField(page, OBSERVE_PROFILE_PAYMENT)).toBe(value);
});

Step("the open order payment method is {string}", async ({ page }, value: string) => {
  expect(await observeField(page, OBSERVE_OPEN_ORDER_PAYMENT)).toBe(value);
});

Step("the last captured payment method is {string}", async ({ page }, value: string) => {
  expect(await observeField(page, OBSERVE_LAST_CAPTURED_PAYMENT)).toBe(value);
});

Step("the profile billing address is {string}", async ({ page }, value: string) => {
  expect(await observeField(page, OBSERVE_PROFILE_BILLING)).toBe(value);
});

Step("the open order billing address is {string}", async ({ page }, value: string) => {
  expect(await observeField(page, OBSERVE_OPEN_ORDER_BILLING)).toBe(value);
});
