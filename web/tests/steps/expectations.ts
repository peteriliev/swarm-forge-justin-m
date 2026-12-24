import { expect, type Locator, type Page } from "@playwright/test";
import {
  CARTON_COUNT_TEXT,
  CASE_SENSITIVE,
  DIGITS_ONLY,
  FIELD_CONTROLS,
  LOGIN_HEADING,
  MAX_OFFERED_START_DATES,
  PASSWORD_INPUT,
  START_DATE_CHOICES,
  STATUS_ACTIVE,
  STATUS_INACTIVE,
  STATUS_ON_HOLD,
  STATUS_PAUSED,
} from "./constants";

const STATUS_TOKENS = new Set<string>([
  STATUS_ACTIVE,
  STATUS_PAUSED,
  STATUS_ON_HOLD,
  STATUS_INACTIVE,
]);

export async function expectSeen(page: Page, text: string): Promise<void> {
  if (STATUS_TOKENS.has(text)) {
    // Body text glues neighbouring tags, and "Inactive" contains "Active".
    await expect(page.getByText(text, { exact: true })).toBeVisible();
    return;
  }
  if (CARTON_COUNT_TEXT.test(text)) {
    // "1 carton" must not pass on "11 cartons" or "1 cartons".
    await expect(page.getByText(cartonCountPattern(text)).first()).toBeVisible();
    return;
  }
  await expect(page.locator("body")).toContainText(text, CASE_SENSITIVE);
}

function cartonCountPattern(text: string): RegExp {
  return new RegExp(`(?:^|[^\\d])${escapeRegExp(text)}(?![A-Za-z])`);
}

export async function expectNotSeen(page: Page, text: string): Promise<void> {
  await expect(page.locator("body")).not.toContainText(text, CASE_SENSITIVE);
  await expectAbsentFromFields(page, text);
  if (DIGITS_ONLY.test(text)) {
    expect(await page.content()).not.toContain(text);
  }
}

export async function expectNoControl(page: Page, name: RegExp): Promise<void> {
  await expect(page.getByRole("link", { name })).toHaveCount(0);
  await expect(page.getByRole("button", { name })).toHaveCount(0);
}

export async function expectNoLoginScreen(page: Page): Promise<void> {
  await expect(page.locator(PASSWORD_INPUT)).toHaveCount(0);
  await expect(page.getByRole("button", { name: LOGIN_HEADING })).toHaveCount(0);
  await expect(page.getByRole("link", { name: LOGIN_HEADING })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: LOGIN_HEADING })).toHaveCount(0);
}

export async function expectOnlyStartDate(page: Page, date: string): Promise<void> {
  await expectSeen(page, date);
  await expectAtMostOneChoice(page, date);
}

export function exactTitle(title: string): RegExp {
  return new RegExp(`^${escapeRegExp(title)}$`);
}

async function expectAbsentFromFields(page: Page, text: string): Promise<void> {
  const values = await page.locator(FIELD_CONTROLS).evaluateAll((elements) =>
    elements.map((element) => (element as HTMLInputElement).value),
  );
  expect(values.join("\n")).not.toContain(text);
}

async function expectAtMostOneChoice(page: Page, date: string): Promise<void> {
  const choices = page.locator(START_DATE_CHOICES);
  const count = await choices.count();
  expect(count).toBeLessThanOrEqual(MAX_OFFERED_START_DATES);
  if (count === 0) {
    return;
  }
  expect(await choiceText(choices)).toContain(date);
}

async function choiceText(choices: Locator): Promise<string> {
  return choices.evaluate((element) => {
    const input = element as HTMLInputElement;
    const label = input.labels?.[0]?.textContent ?? "";
    return `${element.textContent ?? ""} ${label} ${input.value}`;
  });
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
