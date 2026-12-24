import { expect, type Page } from "@playwright/test";
import { DELIVERY_ACCEPTED, DELIVERY_PATH, DELIVERY_REFUSED } from "./constants";

export async function sendDeliveryEvent(page: Page, event: string): Promise<number> {
  const response = await page.request.post(DELIVERY_PATH, { form: { event } });
  return response.status();
}

export async function expectEventAccepted(page: Page, event: string): Promise<void> {
  expect(await sendDeliveryEvent(page, event), `event "${event}" accepted`).toBe(DELIVERY_ACCEPTED);
}

export async function expectEventRefused(page: Page, event: string): Promise<void> {
  expect(await sendDeliveryEvent(page, event), `event "${event}" refused`).toBe(DELIVERY_REFUSED);
}
