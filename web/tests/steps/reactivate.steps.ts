import { Step } from "./fixtures";
import { openReactivatePage, reachReviewWithExampleDetails } from "./reactivate";

// Generic steps: the feature chains them after a When as well as in Then position.
Step("I open the reactivate page", async ({ page }) => {
  await openReactivatePage(page);
});

Step("I reach the review with the example details", async ({ page, entered }) => {
  await reachReviewWithExampleDetails(page, entered);
});
