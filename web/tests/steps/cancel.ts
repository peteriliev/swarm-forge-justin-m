import { expect, type Page } from "@playwright/test";
import {
  CANCEL_PATH,
  CONFIRM_CANCEL_BUTTON,
  OBSERVE_CANCELLATION_PENDING,
  OBSERVE_OUTBOX,
  OUTBOX_ENTRY_SEPARATOR,
} from "./constants";
import { observeField } from "./observe";

export async function openCancelPage(page: Page): Promise<void> {
  await page.goto(CANCEL_PATH);
}

export async function confirmCancellation(page: Page): Promise<void> {
  await page.getByRole("button", { name: CONFIRM_CANCEL_BUTTON, exact: true }).click();
}

export async function expectCancellationPending(page: Page, flag: string): Promise<void> {
  expect(await observeField(page, OBSERVE_CANCELLATION_PENDING)).toBe(flag);
}

/** Counts whole outbox entries, so "cancelled" never matches part of another word. */
export async function expectOutboxCount(page: Page, name: string, count: string): Promise<void> {
  const entries = (await observeField(page, OBSERVE_OUTBOX)).split(OUTBOX_ENTRY_SEPARATOR);
  expect(entries.filter((entry) => entry === name).length).toBe(Number(count));
}
