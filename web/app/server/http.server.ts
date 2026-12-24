import { redirect } from "react-router";

const COOKIE_NAME = "customer_id";
const SEE_OTHER = 303;
const NO_CONTENT = 204;
const NOT_FOUND = 404;
const BAD_REQUEST = 400;
const CONFLICT = 409;
const SEAM_FLAG = "SUBSCRIPTIONS_TEST_SEAMS";
const SEAM_ON = "1";
const DEFAULT_NEXT = "/";

/** Reads the fixture customer id from the httpOnly cookie. */
export function readCustomerId(request: Request): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) {
    return undefined;
  }
  return cookieValue(header, COOKIE_NAME);
}

/** Requires the fixture cookie. A missing cookie returns the visitor to the landing page. */
export function requireCustomer(request: Request): string {
  const customerId = readCustomerId(request);
  if (!customerId) {
    throw redirectSeeOther(DEFAULT_NEXT);
  }
  return customerId;
}

/** True when the seams are on and this browser has not chosen a customer. */
export function showFixturePrompt(request: Request): boolean {
  return testSeamsEnabled() && readCustomerId(request) === undefined;
}

/** Builds the fixture Set-Cookie header. */
export function customerCookie(customerId: string): string {
  const value = encodeURIComponent(customerId);
  return `${COOKIE_NAME}=${value}; HttpOnly; SameSite=Lax; Path=/`;
}

/** Reads one form field as text. A missing field is an empty string. */
export function formText(form: FormData, name: string): string {
  const value = form.get(name);
  if (typeof value !== "string") {
    return "";
  }
  return value;
}

/** Redirects with 303 so the browser follows with GET. */
export function redirectSeeOther(path: string, setCookie?: string): Response {
  const headers: Record<string, string> = {};
  if (setCookie) {
    headers["Set-Cookie"] = setCookie;
  }
  return redirect(path, { status: SEE_OTHER, headers });
}

/** Returns 204 with no body. */
export function noContent(): Response {
  return new Response(null, { status: NO_CONTENT });
}

/** Returns 400 for a seam payload this slice cannot apply. */
export function badRequest(): Response {
  return new Response("Bad request", { status: BAD_REQUEST });
}

/** Returns 409 for an event the open order refuses. */
export function conflict(): Response {
  return new Response("Conflict", { status: CONFLICT });
}

/** True only when the process flag is the character 1, read per request. */
export function testSeamsEnabled(): boolean {
  return process.env[SEAM_FLAG] === SEAM_ON;
}

/** A 404 when the test seams are off. */
export function seamsClosed(): Response | undefined {
  if (testSeamsEnabled()) {
    return undefined;
  }
  return new Response("Not found", { status: NOT_FOUND });
}

/** Accepts a same-origin path and falls back to the landing page. */
export function safeNext(value: string): string {
  if (value.startsWith("/") && !value.startsWith("//")) {
    return value;
  }
  return DEFAULT_NEXT;
}

/** Parses an ISO-8601 instant. */
export function parseInstant(value: string): Date | undefined {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }
  return parsed;
}

function cookieValue(header: string, name: string): string | undefined {
  const prefix = `${name}=`;
  for (const part of header.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return undefined;
}
