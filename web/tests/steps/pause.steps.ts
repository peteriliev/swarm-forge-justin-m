import { Step } from "./fixtures";
import { confirmPause, openPausePage, resumeSubscription } from "./pause";

// Generic steps: the feature chains them after a When as well as in Then position.
Step("I open the pause page", async ({ page }) => {
  await openPausePage(page);
});

Step("I confirm the pause", async ({ page }) => {
  await confirmPause(page);
});

Step("I resume the subscription", async ({ page }) => {
  await resumeSubscription(page);
});
