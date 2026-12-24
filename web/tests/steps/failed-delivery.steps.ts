import { expectLastRefunded, expectRefundCount, reachDispatchedOrder } from "./failed-delivery";
import { Given, Step } from "./fixtures";

Given("I have a dispatched order", async ({ page, entered }) => {
  await reachDispatchedOrder(page, entered);
});

Step("the refund count is {string}", async ({ page }, count: string) => {
  await expectRefundCount(page, count);
});

Step("the last refunded amount is {string}", async ({ page }, pence: string) => {
  await expectLastRefunded(page, pence);
});
