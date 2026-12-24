import { expect, type Page } from "@playwright/test";
import {
  AMBER_YELLOW_EXTRA_CARTONS,
  AMBER_YELLOW_EXTRA_FLAVOUR,
  EDIT_SAVED_TEXT,
  UPDATE_ESTIMATE_BUTTON,
} from "./constants";
import { openEditPage, saveOrderChanges } from "./edit";
import type { EnteredDetails } from "./fixtures";
import { clickContinue, placeAmberSubscription } from "./journey";
import { setCartons } from "./mix";

/** Subscribes with Amber x2, then edits the order (CPD-11) to add Yellow x1. */
export async function placeAmberAndYellowSubscription(
  page: Page,
  entered: EnteredDetails,
): Promise<void> {
  await placeAmberSubscription(page, entered);
  await openEditPage(page);
  await clickContinue(page);
  await setCartons(page, AMBER_YELLOW_EXTRA_FLAVOUR, AMBER_YELLOW_EXTRA_CARTONS);
  await page.getByRole("button", { name: UPDATE_ESTIMATE_BUTTON, exact: true }).click();
  await saveOrderChanges(page);
  await expect(page.locator("body")).toContainText(EDIT_SAVED_TEXT);
}
