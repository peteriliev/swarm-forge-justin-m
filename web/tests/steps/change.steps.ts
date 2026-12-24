import {
  enterRegularStart,
  expectChangeStep,
  expectRegularStart,
  openChangePage,
  saveSchedule,
} from "./change";
import { Step } from "./fixtures";

// Generic steps: the feature chains them after a When as well as in Then position.
Step("I open the change page", async ({ page }) => {
  await openChangePage(page);
});

Step("I enter the regular start date {string}", async ({ page }, value: string) => {
  await enterRegularStart(page, value);
});

Step("I save the schedule", async ({ page }) => {
  await saveSchedule(page);
});

Step("the regular start date is {string}", async ({ page }, value: string) => {
  await expectRegularStart(page, value);
});

Step("I am still on the change {string} step", async ({ page }, step: string) => {
  await expectChangeStep(page, step);
});
