import { expect, type Page } from "@playwright/test";
import { HTML_CONTENT_TYPE, OBSERVE_PATH } from "./constants";

const DEFINITION_PAIR = /<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/gi;

export async function observeField(page: Page, label: string): Promise<string> {
  const values = definitionValues(await observeDocument(page));
  const value = values.get(label);
  expect(value, `missing observe label "${label}"`).toBeDefined();
  return value ?? "";
}

export async function observeDocument(page: Page): Promise<string> {
  const response = await page.request.get(OBSERVE_PATH);
  expect(response.ok()).toBeTruthy();
  expect(response.headers()["content-type"] ?? "").toContain(HTML_CONTENT_TYPE);
  return response.text();
}

export function expectSecretsAbsent(html: string, secrets: readonly string[]): void {
  for (const secret of secrets) {
    expectSecretAbsent(html, secret);
  }
}

function definitionValues(html: string): Map<string, string> {
  const values = new Map<string, string>();
  for (const match of html.matchAll(DEFINITION_PAIR)) {
    values.set(cleanText(match[1] ?? ""), cleanText(match[2] ?? ""));
  }
  return values;
}

function expectSecretAbsent(html: string, secret: string): void {
  if (secret === "") {
    return;
  }
  expect(html).not.toContain(secret);
  expect(cleanText(html)).not.toContain(secret);
}

function cleanText(html: string): string {
  const withoutTags = html.replace(/<[^>]+>/g, " ");
  return decodeEntities(withoutTags).replace(/\s+/g, " ").trim();
}

function decodeEntities(value: string): string {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&apos;", "'")
    .replaceAll("&#x27;", "'");
}
