# Product Specification: IQOSSubscriptions

**Version:** 1.2  
**Author:** Peter Iliev  
**Status:** Approved for MVP Development  
**Revised:** 2026-12-22 — architecture clarified. Behavior, market rules, statuses, and acceptance criteria stay in `features/subscriptions-vertical-slices.md`.  
**Revised:** 2026-12-25 — v1.2 amendment for the UI slices (UI-01 … UI-10): hydration as progressive enhancement, the Playwright projects, and stand-in brand assets. Approved by Peter Iliev. The amended text is marked “v1.2 amendment” below.

`features/subscriptions-vertical-slices.md` wins on behavior. This specification wins on architecture, runtime, and non-functional rules. `Constitution.md` binds how agents build.

## 1. Product Overview

**IQOSSubscriptions** is a server-rendered web shop. An eligible customer configures one recurring delivery of IQOS consumables and then manages that delivery.

The customer sets the order up once and receives it on the chosen cadence, instead of placing the same order by hand each time.

This increment is the shop alone. Integration with the wider commerce platform is a later increment.

**Tagline:**  
*Setup order once, receive regularly.*

## 2. Business Goals & Objectives

- Let loyal IQOS customers order with little effort.
- Increase the value of an individual order.
- Give the business a predictable revenue stream.

These goals stay qualitative in this increment. The slice catalog defines the behavior that serves them.

## 3. Target Users

- An already-eligible IQOS customer who wants a configured delivery on a regular cadence.

The fixture supplies that customer. Authentication, registration, age verification, and the customer-profile product are out of this increment.

## 4. Core Features

The feature list, the journeys, and the acceptance criteria are `features/subscriptions-vertical-slices.md`. This specification does not restate them.

The architecture must support four capabilities. The catalog defines the slices for each one:

- Configure a subscription.
- Show and change the open order.
- Show history.
- Show help and terms.

## 5. How It Works

Journeys are listed in the slice catalog.

Each user action is one same-origin form post to a route action. That action calls one use case.

## 6. System Architecture

### Runtime

- Vite 8, React Router 8 Framework Mode, React 19, TypeScript, and Node.js 24.
- One `vite.config.ts` configures dev, the production build, and Vitest.
- The React Router Vite plugin builds the client and the server. Do not add a second build tool.
- Pages are server-rendered HTML.
- `npm run start` runs `@react-router/serve` as one long-lived Node process. In-memory state dies when that process dies, including in CI.
- The Vite dev server is not the acceptance runtime. A reload may drop module state.
- Out of this increment: Next.js, Vercel, Turbopack, webpack, React Server Components, a second bundler, a single-page application, and a public HTTP API.

> **v1.2 amendment — hydration.** The root renders `<Scripts/>` and the client hydrates, as progressive enhancement. Core flows still work without client JavaScript. Enhancements (for example the live estimate through `useFetcher`, steppers, a disabled Place order until terms are checked, dismissible notices) must not be the only way to complete a flow. The client bundle still does not import `domain/` or the adapters; a lint rule and a postbuild check of `build/client` enforce this. Page models hold only data the page renders, because hydration serializes loader data into the HTML.

### BFF

The BFF is the server half of this same app: React Router loaders and actions. There is no separate BFF process and no public JSON API.

- The browser receives HTML. It does not cache subscription state.
- The BFF reads the customer id from an httpOnly cookie (`HttpOnly`, `SameSite=Lax`, `Path=/`). A fixture route sets that cookie. There is no JWT and no user table.
- The BFF validates the shape of input, calls one use case, and maps the result to a page model.
- GBP formatting and `Europe/London` instants happen only in the BFF. The domain keeps money as integer pence.
- A domain refusal re-renders the same URL with visible field errors.
- An unexpected failure renders a generic page and an error id. The response has no stack trace.
- Mutations are same-origin form posts. Core flows work without client JavaScript.

### Modules

- `domain/` imports neither React Router nor Vite.
- Domain types are `Subscription`, `StandardOrder`, `DeliveryOrder`, `MarketPolicy`, and `Money`.
- Ports, each with an in-memory adapter: `Clock`, `Catalogue`, `Stock`, `CustomerProfile`, `PaymentCapture`, `DeliveryEvents`, `MessageOutbox`.
- `CustomerProfile` holds ship-to, phone, billing address, and payment token for a customer id. The subscription aggregate does not own those fields. A locked order stores a copy of them.
- One composition root per process wires the adapters.
- The client bundle does not import `domain/` or the adapters.
- No `VITE_` environment variables. `PORT` is the only process setting. Market policy is code.

### Navigation

- The URL is the navigation state. Refresh, back, and a direct link open the same page.
- Subscription status transitions live in the domain.
- The configurator draft lives on the server.
- There is no application-wide navigation state machine.

### Clock

- Business time comes from the injected `Clock`.
- A sweep reads that clock.
- A test seam advances the clock. The seam is specified below.

### Test seams

- Acceptance runs the production server build (`npm run start`).
- The fixture-customer route and the clock simulator mount only when `SUBSCRIPTIONS_TEST_SEAMS=1`.
- CI sets that flag. A deployment does not.
- One server process serves each acceptance run.

### Observability

- Operational events are one JSON object per line on stdout.
- Allowed fields: customer id, subscription id, event name, status, error id.
- Address, phone, and card data are not logged.
- `MessageOutbox` records a business message that would have been sent. It is separate from the operational log. This increment delivers nothing to an inbox.

### Check

`npm run check` runs, in order:

1. `tsc --noEmit`
2. Lint, with zero warnings
3. `vitest run`
4. Playwright, executing the shop's Gherkin feature files against `npm run start`

> **v1.2 amendment — Playwright projects.** Step 4 runs two Playwright projects against `npm run start`: `no-js` runs every scenario not tagged `@js` or `@visual`, with JavaScript off; `js` runs only `@js` scenarios, with JavaScript on. `npm run test:visual` runs the `visual` project (`@visual` scenarios, screenshot baselines) inside the `mcr.microsoft.com/playwright:v1.66.1-noble` Docker image, locally and in CI. Baselines are generated and updated only in that image.
>
> A CSS change is acceptable inside a slice that carries its own acceptance scenarios (structure, `@js`, or `@visual`). A slice that only adds CSS with no scenario is still not mergeable.

The Go Gherkin parser in this repository belongs to SwarmForge. It is not the shop's browser runner.

### Later adapters

A later increment replaces in-memory adapters. Pages and domain rules stay. Named futures: SFCC SCAPI, a payment provider, a CMS, a durable store, and a real identity provider.

This increment has no CMS port. Help and terms ship as stand-in copy in the repository.

## 7. Non-Functional Requirements

- **Performance.** No numeric budget in this increment. The browser does not cache subscription state. No extra network hop sits in front of the BFF.
- **Observability.** Section 6 is the rule. Business messages go to `MessageOutbox`. Operational events go to stdout under the allow-list.
- **Security.** No profile or payment data in `localStorage` or `sessionStorage`. The customer id is the only customer identifier stored in the browser, and only in the httpOnly cookie. The PAN is never stored, logged, or rendered. The payment adapter returns a token. Render customer text as React text nodes. Validate input shape. Do not strip characters from names. Unexpected failures use the generic error page.
- **Usability.** en-GB only. Every control has a visible label. The flow works from the keyboard. Errors are text on the page. This increment has no WCAG audit and no i18n framework. One responsive layout. No separate mobile site.
- **Client script.** Core flows are form posts and work without client JavaScript.

> **v1.2 amendment — brand assets.** The logo, carton images, font, and payment-brand marks are neutral stand-ins in this increment: a text “IQOS” wordmark, SVG cartons tinted per flavour, a system font stack, and text payment-brand marks. Colour tokens are taken from the wireframes and marked as stand-ins. Licensed brand assets are a later increment.

## 8. Future Roadmap (Post-MVP)

- SFCC SCAPI as the catalogue and persistence adapter.
- A payment-provider adapter.
- A CMS adapter, replacing the stand-in help and terms copy.
- Internationalization.
- A durable store, before any serverless host.
- A real identity provider.
- The customer-profile product takes ownership of ship-to, phone, billing address, and payment token.

## 9. Assumptions & Constraints

- The customer uses a current mainstream browser.
- Core flows do not require JavaScript.
- The shop runs as one process on one machine. A process restart clears in-memory state.
- The fixture customer is already eligible.

## 10. Success Metrics

This increment succeeds when both of the following are true:

- The acceptance scenarios in `features/subscriptions-vertical-slices.md` pass in Playwright against the production server.
- The change satisfies `Constitution.md`.

---

**Approved by:** Peter Iliev  
**Next Review:** After CPD-01 is live

Behavior and market rules live in `features/subscriptions-vertical-slices.md`. Architecture, runtime, and non-functional rules live in this specification. Agent practice lives in `Constitution.md`.
