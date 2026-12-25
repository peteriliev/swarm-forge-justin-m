import { expect, type Page } from "@playwright/test";
import {
  HELP_PATH,
  HISTORY_SUMMARY_SELECTOR,
  TERMS_HEADING_COUNT,
  TERMS_HEADING_SELECTOR,
  TERMS_ITEM_SELECTOR,
  TERMS_PATH,
  TERMS_PARAGRAPH_SELECTOR,
} from "./constants";

export async function openHelpPage(page: Page): Promise<void> {
  await page.goto(HELP_PATH);
}

export async function openTermsPage(page: Page): Promise<void> {
  await page.goto(TERMS_PATH);
}

/** Opens the accordion whose summary is exactly the question. */
export async function expandHelpQuestion(page: Page, question: string): Promise<void> {
  const escaped = question.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await page.locator(HISTORY_SUMMARY_SELECTOR, { hasText: new RegExp(`^\\s*${escaped}\\s*$`) }).click();
}

/** Item i of the ordered list must have the heading i as its h2 or h3 text. */
export async function expectTermsHeadings(page: Page, headings: string[]): Promise<void> {
  const items = page.locator(TERMS_ITEM_SELECTOR);
  for (const [index, heading] of headings.entries()) {
    const title = items.nth(index).locator(TERMS_HEADING_SELECTOR).first();
    await expect(title).toHaveText(heading);
  }
}

export async function expectEveryTermsParagraph(page: Page): Promise<void> {
  const items = page.locator(TERMS_ITEM_SELECTOR);
  await expect(items).toHaveCount(TERMS_HEADING_COUNT);
  for (let index = 0; index < TERMS_HEADING_COUNT; index += 1) {
    const paragraph = items.nth(index).locator(TERMS_PARAGRAPH_SELECTOR).first();
    await expect(paragraph).toHaveText(/\S/);
  }
}
