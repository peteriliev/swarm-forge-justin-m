import { expect } from "@playwright/test";
import { Then } from "./fixtures";
import {
  expectBaseline,
  expectFirstFocusIsLink,
  expectLinkTargetsMain,
  expectOneMain,
} from "./shell";

Then("the page has exactly one main region", async ({ page }) => {
  await expectOneMain(page);
});

Then("the header shows the wordmark {string}", async ({ page }, text: string) => {
  await expect(page.getByRole("banner").getByText(text, { exact: true })).toBeVisible();
});

Then("the first focusable control is the link {string}", async ({ page }, name: string) => {
  await expectFirstFocusIsLink(page, name);
});

Then("the link {string} targets the main region", async ({ page }, name: string) => {
  await expectLinkTargetsMain(page, name);
});

Then("the footer says {string}", async ({ page }, text: string) => {
  await expect(page.getByRole("contentinfo")).toContainText(text);
});

Then("the page matches baseline {string} at {string}", async ({ page }, name: string, size: string) => {
  await expectBaseline(page, name, size);
});
