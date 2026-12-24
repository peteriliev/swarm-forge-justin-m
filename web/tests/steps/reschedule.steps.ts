import { expect } from "@playwright/test";
import {
  LABEL_NEW_START_DATE,
  OBSERVE_STANDARD_WINDOW_START,
  RESCHEDULE_PATH,
  SAVE_NEW_DATE_BUTTON,
} from "./constants";
import { enterLabeled } from "./fields";
import { Step, Then } from "./fixtures";
import { observeField } from "./observe";

// Generic steps: the feature chains them after a When as well as in Then position.
Step("I open the reschedule page", async ({ page }) => {
  await page.goto(RESCHEDULE_PATH);
});

Step("I enter the new start date {string}", async ({ page }, date: string) => {
  await enterLabeled(page, LABEL_NEW_START_DATE, date);
});

Step("I save the new date", async ({ page }) => {
  await page.getByRole("button", { name: SAVE_NEW_DATE_BUTTON, exact: true }).click();
});

Then("the stored standard window starts {string}", async ({ page }, start: string) => {
  expect(await observeField(page, OBSERVE_STANDARD_WINDOW_START)).toBe(start);
});
