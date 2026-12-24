import { expect, type APIResponse } from "@playwright/test";
import {
  CLOCK_PATH,
  DASHBOARD_PATH,
  DASHBOARD_URL,
  FIXTURE_CUSTOMER_LABEL,
  FIXTURE_USE_BUTTON,
  DATE_URL,
  DETAILS_URL,
  EDIT_CONTROL,
  LABEL_ADDRESS_LINE_1,
  LABEL_CARD_NUMBER,
  LABEL_CITY,
  LABEL_EXPIRY_MONTH,
  LABEL_EXPIRY_YEAR,
  LABEL_FULL_NAME,
  LABEL_PHONE,
  LABEL_POSTCODE,
  LANDING_PATH,
  MARKETING_LABEL,
  OBSERVE_CAPTURE,
  OBSERVE_MARKETING,
  OBSERVE_OUTBOX,
  OBSERVE_STATUS,
  OBSERVE_SUBSCRIPTIONS,
  OBSERVE_TERMS,
  STATUS_PATH,
  PAYMENT_URL,
  PLACE_ORDER_BUTTON,
  RESET_PATH,
  RESCHEDULE_CONTROL,
  REVIEW_PATH,
  REVIEW_URL,
  SKIP_CONTROL,
  TERMS_LABEL_PREFIX,
} from "./constants";
import {
  exactTitle,
  expectNoControl,
  expectNoLoginScreen,
  expectNotSeen,
  expectOnlyStartDate,
  expectSeen,
} from "./expectations";
import { enterLabeled, enterTracked } from "./fields";
import { Given, Step, Then, When, type Probe } from "./fixtures";
import {
  clickContinue,
  openStartDate,
  placeAmberSubscription,
  reachCheckoutDetails,
  reachPayment,
  reachReviewUnchecked,
} from "./journey";
import { expectSecretsAbsent, observeDocument, observeField } from "./observe";
import { postFixture, postSeam } from "./seams";

Given("the subscription simulator is reset", async ({ page }) => {
  await postSeam(page, RESET_PATH);
});

Given("I am fixture customer {string}", async ({ page }, customerId: string) => {
  await postFixture(page, customerId);
});

Given("I have no fixture customer", async ({ page }) => {
  await page.context().clearCookies();
});

Step("the clock is {string}", async ({ page }, instant: string) => {
  await postSeam(page, CLOCK_PATH, { instant });
});

Given("I have reached checkout details", async ({ page }) => {
  await reachCheckoutDetails(page);
});

Given("I have entered valid delivery details", async ({ page, entered }) => {
  await reachPayment(page, entered);
});

Given("I am on the review page with marketing left unchecked", async ({ page, entered }) => {
  await reachReviewUnchecked(page, entered);
});

Given("I have an active subscription", async ({ page, entered }) => {
  await placeAmberSubscription(page, entered);
});

Given("the subscription status is {string}", async ({ page }, status: string) => {
  await postSeam(page, STATUS_PATH, { status });
});

const ICON_STATUS = 200;
const ICO_SIGNATURE = Buffer.from([0, 0, 1, 0]);
const ROUTE_MISS = "No route matches";

When("I open the landing page", async ({ page }) => {
  await page.goto(LANDING_PATH);
});

When("I open the dashboard", async ({ page }) => {
  await page.goto(DASHBOARD_PATH);
});

When("I open the review page", async ({ page }) => {
  await page.goto(REVIEW_PATH);
});

When("I enter customer id {string}", async ({ page }, value: string) => {
  await enterLabeled(page, FIXTURE_CUSTOMER_LABEL, value);
});

When("I use this customer", async ({ page }) => {
  await page.getByRole("button", { name: FIXTURE_USE_BUTTON, exact: true }).click();
});

When("I request {string}", async ({ page, probe }, path: string) => {
  await rememberResponse(probe, await page.request.get(path));
});

When("I open the start-date step", async ({ page }) => {
  await openStartDate(page);
  await expect(page).toHaveURL(DATE_URL);
});

When("I follow {string}", async ({ page }, name: string) => {
  await page.getByRole("link", { name, exact: true }).click();
});

When("I continue", async ({ page }) => {
  await clickContinue(page);
});

When("I place the order", async ({ page }) => {
  await page.getByRole("button", { name: PLACE_ORDER_BUTTON, exact: true }).click();
});

When("I reload the dashboard", async ({ page }) => {
  await expect(page).toHaveURL(DASHBOARD_URL);
  await page.reload();
});

When("I opt in to marketing", async ({ page }) => {
  await page.getByRole("checkbox", { name: MARKETING_LABEL, exact: true }).check();
});

When("I accept the terms {string}", async ({ page }, version: string) => {
  const name = `${TERMS_LABEL_PREFIX}${version}`;
  await page.getByRole("checkbox", { name, exact: true }).check();
});

When("I enter full name {string}", async ({ page, entered }, value: string) => {
  await enterTracked(page, entered, "fullName", LABEL_FULL_NAME, value);
});

When("I enter phone {string}", async ({ page, entered }, value: string) => {
  await enterTracked(page, entered, "phone", LABEL_PHONE, value);
});

When("I enter address line 1 {string}", async ({ page }, value: string) => {
  await enterLabeled(page, LABEL_ADDRESS_LINE_1, value);
});

When("I enter city {string}", async ({ page }, value: string) => {
  await enterLabeled(page, LABEL_CITY, value);
});

When("I enter postcode {string}", async ({ page, entered }, value: string) => {
  await enterTracked(page, entered, "postcode", LABEL_POSTCODE, value);
});

When("I enter card number {string}", async ({ page, entered }, value: string) => {
  await enterTracked(page, entered, "cardNumber", LABEL_CARD_NUMBER, value);
});

When("I enter expiry month {string}", async ({ page }, value: string) => {
  await enterLabeled(page, LABEL_EXPIRY_MONTH, value);
});

When("I enter expiry year {string}", async ({ page }, value: string) => {
  await enterLabeled(page, LABEL_EXPIRY_YEAR, value);
});

When(
  "I submit checkout details with full name {string} and phone {string} and postcode {string}",
  async ({ page, entered }, fullName: string, phone: string, postcode: string) => {
    await enterTracked(page, entered, "fullName", LABEL_FULL_NAME, fullName);
    await enterTracked(page, entered, "phone", LABEL_PHONE, phone);
    await enterTracked(page, entered, "postcode", LABEL_POSTCODE, postcode);
    await clickContinue(page);
  },
);

Then("the response is an icon", async ({ probe }) => {
  expect(probe.status).toBe(ICON_STATUS);
  expect(probe.contentType).toContain("image/");
  expect(probe.body.subarray(0, ICO_SIGNATURE.length)).toEqual(ICO_SIGNATURE);
  expect(probe.body.toString("utf8")).not.toContain(ROUTE_MISS);
});

Then("the page title says {string}", async ({ page }, title: string) => {
  await expect(page).toHaveTitle(exactTitle(title));
});

Then("the page does not contain {string}", async ({ page }, text: string) => {
  expect(await page.content()).not.toContain(text);
});

Then("I see {string}", async ({ page }, text: string) => {
  await expectSeen(page, text);
});

Then("I do not see {string}", async ({ page }, text: string) => {
  await expectNotSeen(page, text);
});

Then("I do not see a login screen", async ({ page }) => {
  await expectNoLoginScreen(page);
});

Then("I do not see an edit control", async ({ page }) => {
  await expectNoControl(page, EDIT_CONTROL);
});

Then("I do not see a skip control", async ({ page }) => {
  await expectNoControl(page, SKIP_CONTROL);
});

Then("I do not see a reschedule control", async ({ page }) => {
  await expectNoControl(page, RESCHEDULE_CONTROL);
});

Then("the only start date offered is {string}", async ({ page }, date: string) => {
  await expectOnlyStartDate(page, date);
});

Then("I am on the checkout details page", async ({ page }) => {
  await expect(page).toHaveURL(DETAILS_URL);
});

Then("I am on the payment page", async ({ page }) => {
  await expect(page).toHaveURL(PAYMENT_URL);
});

Then("I am on the review page", async ({ page }) => {
  await expect(page).toHaveURL(REVIEW_URL);
});

Then("the capture count is {string}", async ({ page }, count: string) => {
  expect(await observeField(page, OBSERVE_CAPTURE)).toBe(count);
});

Then("the outbox includes {string}", async ({ page }, eventName: string) => {
  expect(await observeField(page, OBSERVE_OUTBOX)).toContain(eventName);
});

Then("the outbox is {string}", async ({ page }, events: string) => {
  expect(await observeField(page, OBSERVE_OUTBOX)).toBe(events);
});

Then("the stored subscription count is {string}", async ({ page }, count: string) => {
  expect(await observeField(page, OBSERVE_SUBSCRIPTIONS)).toBe(count);
});

Then("the stored terms version is {string}", async ({ page }, version: string) => {
  expect(await observeField(page, OBSERVE_TERMS)).toBe(version);
});

Then("the stored marketing opt-in is {string}", async ({ page }, choice: string) => {
  expect(await observeField(page, OBSERVE_MARKETING)).toBe(choice);
});

Then("the stored status is {string}", async ({ page }, status: string) => {
  expect(await observeField(page, OBSERVE_STATUS)).toBe(status);
});

Then(
  "the observe page does not show the name, the phone, the postcode, or the card number",
  async ({ page, entered }) => {
    const html = await observeDocument(page);
    expectSecretsAbsent(html, [
      entered.fullName,
      entered.phone,
      entered.postcode,
      entered.cardNumber,
    ]);
  },
);

async function rememberResponse(probe: Probe, response: APIResponse): Promise<void> {
  probe.status = response.status();
  probe.contentType = response.headers()["content-type"] ?? "";
  probe.body = Buffer.from(await response.body());
}
