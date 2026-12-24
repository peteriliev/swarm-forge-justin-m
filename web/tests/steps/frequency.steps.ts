import { When } from "./fixtures";
import { chooseFrequency, openFrequencyStep, openItemsStepWithFrequency } from "./frequency";

When("I open the frequency step", async ({ page }) => {
  await openFrequencyStep(page);
});

When("I choose the frequency {string}", async ({ page }, frequency: string) => {
  await chooseFrequency(page, frequency);
});

When("I open the items step with frequency {string}", async ({ page }, frequency: string) => {
  await openItemsStepWithFrequency(page, frequency);
});
