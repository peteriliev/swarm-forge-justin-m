import { Given } from "./fixtures";
import { placeAmberAndYellowSubscription } from "./stock-hold";

Given("I have an active subscription with Amber and Yellow", async ({ page, entered }) => {
  await placeAmberAndYellowSubscription(page, entered);
});
