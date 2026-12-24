import {
  confirmCancellation,
  expectCancellationPending,
  expectOutboxCount,
  openCancelPage,
} from "./cancel";
import { Step } from "./fixtures";

// Generic steps: the feature chains them after a When as well as in Then position.
Step("I open the cancel page", async ({ page }) => {
  await openCancelPage(page);
});

Step("I confirm the cancellation", async ({ page }) => {
  await confirmCancellation(page);
});

Step("the cancellation pending flag is {string}", async ({ page }, flag: string) => {
  await expectCancellationPending(page, flag);
});

Step("the outbox count of {string} is {string}", async ({ page }, name: string, count: string) => {
  await expectOutboxCount(page, name, count);
});
