import { expect, type Page } from "@playwright/test";
import {
  CLOCK_PATH,
  CUTOFF_PASSED_INSTANT,
  DASHBOARD_PATH,
  DISPATCHED_STATUS_TEXT,
  OBSERVE_LAST_REFUNDED,
  OBSERVE_REFUND_CALLS,
} from "./constants";
import { expectEventAccepted } from "./delivery";
import type { EnteredDetails } from "./fixtures";
import { placeAmberSubscription } from "./journey";
import { observeField } from "./observe";
import { postSeam } from "./seams";

/** Subscribes, passes the cut-off (capture 9900), then dispatches the order. */
export async function reachDispatchedOrder(page: Page, entered: EnteredDetails): Promise<void> {
  await placeAmberSubscription(page, entered);
  await postSeam(page, CLOCK_PATH, { instant: CUTOFF_PASSED_INSTANT });
  await page.goto(DASHBOARD_PATH);
  await expectEventAccepted(page, "dispatch");
  await page.goto(DASHBOARD_PATH);
  await expect(page.locator("body")).toContainText(DISPATCHED_STATUS_TEXT);
}

export async function expectRefundCount(page: Page, count: string): Promise<void> {
  expect(await observeField(page, OBSERVE_REFUND_CALLS)).toBe(count);
}

export async function expectLastRefunded(page: Page, pence: string): Promise<void> {
  expect(await observeField(page, OBSERVE_LAST_REFUNDED)).toBe(pence);
}
