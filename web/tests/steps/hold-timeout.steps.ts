import { Given, Step } from "./fixtures";
import { expectHoldStarted, reachDeclinedPaymentHold } from "./hold-timeout";

Given("I have a declined payment hold", async ({ page, entered }) => {
  await reachDeclinedPaymentHold(page, entered);
});

Step("the hold started is {string}", async ({ page }, date: string) => {
  await expectHoldStarted(page, date);
});
