import { expect } from "@playwright/test";
import { OBSERVE_CANCELLED_REASON } from "./constants";
import { Step, Then } from "./fixtures";
import { observeField } from "./observe";
import { chooseSkipLength, confirmSkip, openSkipPage } from "./skip";

// Generic steps: the feature chains them after a When as well as in Then position.
Step("I open the skip page", async ({ page }) => {
  await openSkipPage(page);
});

Step("I choose the skip length {string}", async ({ page }, length: string) => {
  await chooseSkipLength(page, length);
});

Step("I confirm the skip", async ({ page }) => {
  await confirmSkip(page);
});

Then("the cancelled order reason is {string}", async ({ page }, reason: string) => {
  expect(await observeField(page, OBSERVE_CANCELLED_REASON)).toBe(reason);
});
