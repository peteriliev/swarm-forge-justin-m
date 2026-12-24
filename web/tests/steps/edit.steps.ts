import {
  expectCartonsValue,
  expectEditStep,
  expectTypeChecked,
  openEditPage,
  saveOrderChanges,
} from "./edit";
import { Step } from "./fixtures";

// Generic steps: the feature chains them after a When as well as in Then position.
Step("I open the edit page", async ({ page }) => {
  await openEditPage(page);
});

Step("I save the order changes", async ({ page }) => {
  await saveOrderChanges(page);
});

Step("the product type {string} is checked", async ({ page }, type: string) => {
  await expectTypeChecked(page, type, true);
});

Step("the product type {string} is not checked", async ({ page }, type: string) => {
  await expectTypeChecked(page, type, false);
});

Step("the cartons for {string} are {string}", async ({ page }, flavour: string, value: string) => {
  await expectCartonsValue(page, flavour, value);
});

Step("I am still on the edit {string} step", async ({ page }, step: string) => {
  await expectEditStep(page, step);
});
