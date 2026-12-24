import { expect, type APIResponse, type Page } from "@playwright/test";
import {
  CUSTOMER_COOKIE,
  FIXTURE_PATH,
  HTTP_CLIENT_ERROR,
  LANDING_PATH,
  REDIRECT_STATUS,
} from "./constants";

export async function postSeam(
  page: Page,
  path: string,
  form?: Record<string, string>,
): Promise<void> {
  const response = await page.request.post(path, form === undefined ? {} : { form });
  expect(response.status()).toBeLessThan(HTTP_CLIENT_ERROR);
}

export async function postFixture(page: Page, customerId: string): Promise<void> {
  const response = await page.request.post(FIXTURE_PATH, {
    form: { customerId, next: LANDING_PATH },
    maxRedirects: 0,
  });
  expect(response.status()).toBe(REDIRECT_STATUS);
  expectFixtureCookie(setCookieHeader(response), customerId);
}

function setCookieHeader(response: APIResponse): string {
  const headers = response
    .headersArray()
    .filter((header) => header.name.toLowerCase() === "set-cookie");
  expect(headers.length).toBeGreaterThan(0);
  return headers.map((header) => header.value).join("\n");
}

function expectFixtureCookie(header: string, customerId: string): void {
  const attributes = header.toLowerCase();
  expect(header).toContain(`${CUSTOMER_COOKIE}=${customerId}`);
  expect(attributes).toContain("httponly");
  expect(attributes).toContain("samesite=lax");
  expect(attributes).toContain("path=/");
}
