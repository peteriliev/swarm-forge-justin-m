import { expect, type Locator, type Page } from "@playwright/test";
import {
  CLOCK_PATH,
  CUTOFF_CLOCK_SUFFIX,
  DASHBOARD_PATH,
  FIRST_CUTOFF_UTC_MS,
  FORTNIGHT_DAYS,
  HISTORY_PATH,
  HISTORY_ROW_SELECTOR,
  HISTORY_SUMMARY_SELECTOR,
  ISO_DATE_LENGTH,
  MS_PER_DAY,
} from "./constants";
import { expectEventAccepted } from "./delivery";
import { postSeam } from "./seams";

export type HistoryRow = { window: string; status: string; total: string };

export async function openHistoryPage(page: Page): Promise<void> {
  await page.goto(HISTORY_PATH);
}

export async function expectHistoryRowCount(page: Page, count: number): Promise<void> {
  await expect(page.locator(HISTORY_ROW_SELECTOR)).toHaveCount(count);
}

/** Row i of the table must match history row i from the top, by its summary text. */
export async function expectHistoryRows(page: Page, rows: HistoryRow[]): Promise<void> {
  const summaries = page.locator(`${HISTORY_ROW_SELECTOR} > ${HISTORY_SUMMARY_SELECTOR}`);
  for (const [index, row] of rows.entries()) {
    await expectSummary(summaries.nth(index), row);
  }
}

export async function expandHistoryRow(page: Page, window: string): Promise<void> {
  await page.locator(HISTORY_SUMMARY_SELECTOR, { hasText: window }).first().click();
}

/** Completes bi-weekly deliveries: capture after each cut-off, then dispatch and deliver. */
export async function completeDeliveries(page: Page, count: number): Promise<void> {
  for (let index = 0; index < count; index += 1) {
    await postSeam(page, CLOCK_PATH, { instant: cutoffClock(index) });
    await page.goto(DASHBOARD_PATH);
    await expectEventAccepted(page, "dispatch");
    await expectEventAccepted(page, "delivered");
  }
}

/** 00:01Z on the cut-off day, so BST (UTC+1) still lands after the 00:00 London cut-off. */
export function cutoffClock(deliveryIndex: number): string {
  const day = FIRST_CUTOFF_UTC_MS + deliveryIndex * FORTNIGHT_DAYS * MS_PER_DAY;
  return `${new Date(day).toISOString().slice(0, ISO_DATE_LENGTH)}${CUTOFF_CLOCK_SUFFIX}`;
}

async function expectSummary(summary: Locator, row: HistoryRow): Promise<void> {
  await expect(summary).toContainText(row.window);
  await expect(summary).toContainText(row.status);
  await expect(summary).toContainText(row.total);
}
