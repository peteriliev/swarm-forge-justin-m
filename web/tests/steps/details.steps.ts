import { expect } from "@playwright/test";
import { OBSERVE_OPEN_ORDER_SHIP_TO, OBSERVE_PROFILE_SHIP_TO } from "./constants";
import {
  enterCountry,
  expectFieldValue,
  lookUpPostcode,
  openChangeDetailsPage,
  saveDetails,
} from "./details";
import { Step } from "./fixtures";
import { observeField } from "./observe";

// Generic steps: the feature chains them after a When as well as in Then position.
Step("I open the change details page", async ({ page }) => {
  await openChangeDetailsPage(page);
});

Step("I enter country {string}", async ({ page }, value: string) => {
  await enterCountry(page, value);
});

Step("I look up the postcode", async ({ page }) => {
  await lookUpPostcode(page);
});

Step("I save my details", async ({ page }) => {
  await saveDetails(page);
});

Step("the field {string} is {string}", async ({ page }, label: string, value: string) => {
  await expectFieldValue(page, label, value);
});

Step("the profile ship-to is {string}", async ({ page }, value: string) => {
  expect(await observeField(page, OBSERVE_PROFILE_SHIP_TO)).toBe(value);
});

Step("the open order ship-to is {string}", async ({ page }, value: string) => {
  expect(await observeField(page, OBSERVE_OPEN_ORDER_SHIP_TO)).toBe(value);
});
