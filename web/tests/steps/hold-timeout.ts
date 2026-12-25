import { expect, type Page } from "@playwright/test";
import {
  CAPTURE_PATH,
  CLOCK_PATH,
  CUTOFF_PASSED_INSTANT,
  DASHBOARD_PATH,
  DECLINE_MODE,
  OBSERVE_HOLD_STARTED,
} from "./constants";
import type { EnteredDetails } from "./fixtures";
import { placeAmberSubscription } from "./journey";
import { observeField } from "./observe";
import { postSeam } from "./seams";

/** Subscribes, primes a decline and passes the cut-off, which leaves the subscription OnHold. */
export async function reachDeclinedPaymentHold(
  page: Page,
  entered: EnteredDetails,
): Promise<void> {
  await placeAmberSubscription(page, entered);
  await postSeam(page, CAPTURE_PATH, { mode: DECLINE_MODE });
  await postSeam(page, CLOCK_PATH, { instant: CUTOFF_PASSED_INSTANT });
  await page.goto(DASHBOARD_PATH);
}

export async function expectHoldStarted(page: Page, date: string): Promise<void> {
  expect(await observeField(page, OBSERVE_HOLD_STARTED)).toBe(date);
}
