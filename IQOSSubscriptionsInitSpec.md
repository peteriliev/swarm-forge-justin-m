# Product Specification: IQOSSubscriptions

**Version:** 1.0  
**Author:** Peter Iliev  
**Status:** Approved for MVP Development  

## 1. Product Overview

**IQOSSubscriptions** is a standalone server-rendered shop for recurring deliveries of HEETS and VEEV cartons. In this product that recurring delivery is a subscription. A customer has one subscription. It is not tied to a device subscription.

The shop shows an estimate at checkout. The price charged is the catalogue price in force when the order is processed. The card or wallet is stored as a token and captured only then, before shipment.

The shop sits beside an owning commerce platform through one host seam. That platform, represented in this increment by a dev/test fixture, supplies an already-eligible customer id. Authentication, registration, and the customer-profile product are outside this increment.

Behavior, market numbers, status rules, and acceptance criteria are the catalog: `features/subscriptions-vertical-slices.md`. This file is the architecture source of truth. Where they disagree on behavior, the catalog wins. Where they disagree on architecture, this file wins.

**Tagline (non-normative):**  
IQOS products subscriptions are customer friendly, flexible, and transparent.

The tagline is not page copy. The landing promise is the one in CPD-01.

## 2. Business Goals & Objectives

- Let an eligible customer start, steer, pause, cancel, and reactivate one subscription without a fee and without a commitment period.
- Charge the catalogue price in force at processing, before shipment. Checkout shows an estimate and does not capture.
- Make the next delivery window, the cut-off, and the difference between an estimate and a captured amount obvious on the dashboard.
- Keep this increment a subscription shop. Authentication, the customer-profile product, IQOS CLUB points, promo codes, cross-sell, and CRM delivery stay outside it. My Details, the single ship-to, and the single payment token stay in.

## 3. Target Users

- Already-eligible adult IQOS customers in the United Kingdom reference market. The fixture supplies a customer id. The customer does not register or sign in inside this shop.
- The adult-only notice is visible: these products are not risk-free and are addictive, and they are for adult use only. Age verification itself belongs to the owning platform and is assumed done before the fixture is issued.

Call-centre, store, coach, and logistics operators have no UI in this increment.

## 4. Core Features

Acceptance criteria stay in the catalog. The shop is a subscription shell (name and adult-only notice), not the full IQOS.com chrome. The journeys are:

1. **Subscribe.** Landing, configurator, checkout estimate, confirmation, and the active dashboard (CPD-01, CPD-03, CPD-04).
2. **One subscription.** An empty dashboard offers a way in. A customer who already has a subscription, in any stored status, cannot create a second one (CPD-02).
3. **Steer the next delivery.** Reschedule, skip, edit items, edit frequency and dates, and change the delivery address (CPD-08, CPD-09, CPD-11, CPD-12, CPD-13).
4. **Pay and bill.** Replace the single payment token and the billing address. Saving does not capture (CPD-14).
5. **Stop and return.** Pause and resume, or cancel without a fee. Resume does not open checkout. Reactivate from `Inactive`, or from `OnHold` when the customer chooses Reactivate, goes through the configurator and checkout (CPD-10, CPD-15, CPD-16).
6. **Fulfill.** Cut-off locks the open order, processing re-rates and captures, and a delivery confirmation opens the next cycle. Stock-out and failed delivery put the subscription on hold. A flavour edit can clear a stock hold and return to `Active` with no checkout. Failed delivery comes back only through Reactivate. Ninety days of inaction ends the hold (CPD-05, CPD-06, CPD-07, CPD-17, CPD-18, CPD-19).
7. **Look back.** Order history, help, and the terms page for version `cpd-gtc-2020-08` (CPD-20, CPD-21).

## 5. How It Works (High-Level Workflow)

The reference market is `uk-screenshot-2020`. Limits, prices, and the estimate formula are named market settings in the catalog. The customer uses the long-lived app on one machine. This increment does not deploy.

1. **Enter.** A fixture route sets a cookie that carries the customer id. The customer opens the shop already eligible.
2. **Subscribe.** The configurator records types, flavours, carton counts, frequency, and the first window. Checkout collects ship-to, phone, billing address, and a payment token, and requires the terms. Place order stores the subscription and a scheduled order. It does not capture.
3. **Steer.** Before cut-off the open order can be rescheduled, skipped, or edited, and the address or token can change. After cut-off, item and frequency edits apply to the standard order and therefore to the following cycle only. An address or token change updates the profile immediately and the next `Scheduled` order, and leaves the locked snapshot as it was. Pause and cancel are not edits: a `Processing` or `Dispatched` order continues, and no following order is created until resume or a new checkout.
4. **Fulfill.** Every page read and every command runs the projector at the clock's current instant first. Past cut-off, the projector locks an in-stock order, re-rates from the catalogue, and captures once. A dispatched event marks the order `Dispatched`. A delivery confirmation marks it `Delivered` and opens the next `Scheduled` order from the standard order.
5. **Stop or recover.** Pause, cancel, hold, resume, and reactivate follow the catalog. Resume from pause does not open checkout. A flavour edit can clear a stock hold and return to `Active` with no checkout (CPD-17). Reactivate from `Inactive`, or from `OnHold` when the customer chooses Reactivate, runs the configurator and checkout again (CPD-16). The subscription becomes `Active` only after Place order.

## 6. System Architecture

### Runtime

- The application lives in `web/` in this repository. Language is TypeScript. This document does not create that application.
- Vite 8.4 or newer, below 9, is the only bundler. Vite 8.0.x is not sufficient. Dev, production, and unit tests share one `vite.config.ts` and one Rolldown pipeline. React Router 8 Framework Mode renders on the server through Vite's environment API. A route `loader` reads. A route `action` mutates. Both run in the server environment of the same Node process. There is no public HTTP API and no client-side SPA.
- Node.js 24 and React 19. The app is ESM.
- The subscription runtime is one long-lived production process on one machine, including the process CI starts for acceptance. This repository owns that process. `npm run start` boots a thin Node server on the React Router Express adapter (`@react-router/express`) with `NODE_ENV=production`. `@react-router/serve` is not the server: it cannot host the fixture, the reset, or this composition root. In that process the module cache survives across requests, so in-memory ports survive too. A second instance would split that state. The process is not a public host.
- `npm run dev` is the Vite dev server. A reload, and the development app server, drop module-scope state. That reset is expected while editing. Acceptance does not run against the dev server.
- The server reads no required environment variables in this increment. No `.env` file is part of the walking skeleton. Restarting the production process clears subscription state. That is expected.

### Layout

CPD-01 uses this tree and these paths. Later slices do not invent a second map.

- `web/vite.config.ts` and `web/react-router.config.ts`
- `web/app/root.tsx` and `web/app/routes/**` for loaders and actions
- `web/domain/**` for the domain
- `web/server/composition.ts` and `web/server/**` for the composition root and the in-memory adapters

| Path | Page |
|---|---|
| `/` | Landing |
| `/configure` | Configurator |
| `/checkout` | Checkout |
| `/confirmation` | Confirmation |
| `/dashboard` | Dashboard |
| `/dashboard/reschedule` | Reschedule |
| `/dashboard/skip` | Skip |
| `/dashboard/items` | Edit items |
| `/dashboard/frequency` | Edit frequency and dates |
| `/details` | My Details |
| `/history` | Order history |
| `/help` | Help |
| `/terms` | Terms, version `cpd-gtc-2020-08` |
| `/fixture` | Sets the customer-id cookie. Outside the customer shell. |
| `/simulator` | Clock, delivery events, and reset. Outside the customer shell. Present for tests. |

### Domain

The domain sits in the middle and imports neither React Router nor Vite. Transition rules are pure functions of `(state, instant, drained events)`.

- Aggregates and values: `Subscription`, `StandardOrder`, `DeliveryOrder`, `MarketPolicy`, `Money`, `PaymentToken`.
- Stored subscription statuses: `Active`, `Paused`, `OnHold`, `Inactive`. `NoStatus` is the read model when the customer has no row. It is not stored. A second row is refused in every stored status, including `Inactive` and `Paused`.
- Delivery order statuses: `Scheduled`, `Processing`, `Dispatched`, `Delivered`, `Cancelled`, `Undelivered`.
- `PaymentToken` is a discriminated union: a card (`visa`, `mastercard`, or `amex`, with last 4 and expiry), PayPal, or Direct Debit (Sofort). The 30-day expiry warning applies to a card only.
- Ship-to, phone, billing address, and payment token are not fields of `Subscription`. A `Scheduled` order holds a working copy of those profile values. The projector freezes that copy when the order locks. A later profile edit updates the profile and any order that is still `Scheduled`. A `Processing`, `Dispatched`, `Delivered`, `Cancelled`, or `Undelivered` snapshot stays as it was.
- Amounts, carton limits, cut-off, tax, and shipping are read from `MarketPolicy`. Pages format money. They do not hardcode the market arithmetic. Every port that moves an amount speaks `Money` as integer pence.

### Ports

This increment ships in-memory adapters only.

| Port | Role |
|---|---|
| `Clock` | The only time source. Tests and the simulator set it. |
| `Catalogue` | RSP and commitment prices used at estimate and again at processing. |
| `Stock` | Fixture availability. A zero-stock flavour can be shown and cannot be added. |
| `CustomerProfile` | Ship-to, phone, billing address, and one payment token, keyed by customer id. |
| `PaymentCapture` | Primeable approve, decline, and refund. No payment service provider. |
| `DeliveryEvents` | A queue of dispatched, delivered, and failed. No carrier name, tracking number, or label. The projector drains it. |
| `MessageOutbox` | Records that a message would have been sent. Nothing is delivered. |
| `PostcodeLookup` | The CPD-13 directory. `N5 3TW` resolves to the catalog address. Any other postcode is typed by hand. |

`CustomerProfile` is a port so a later profile product can own those fields without rewriting subscription rules.

### Identity seam

There is no user table and no login session. A dev/test fixture route sets an httpOnly cookie whose value is the customer id. The fixture yields no email and no other profile field. The confirmation line in CPD-16 that names an email is a fixed stand-in sentence. Loaders and actions read that cookie in one host module and pass the id into the domain. Domain functions take the customer id as an argument. They do not read cookies.

The fixture route is registered on the production acceptance process and is absent from the customer shell. It is an impersonation switch for this increment.

### Time and side effects

`project` lives in `web/server/` and is called only through the composition root. Every loader and every action calls it with `Clock.now()` before reading or mutating. There is no cron and no background sweep.

`project` is the only writer of cut-off lock, re-rate, capture, entering a stock hold, the next cycle after delivery, the out-of-stock cut-off, and the 90-day on-hold timeout. CPD-05 adds the lock. CPD-06 adds re-rate and capture to that same call. The finished call does both when the clock is past cut-off and the paid lines are in stock.

Customer commands write pause, resume, cancel, reactivation, edits, and the clearing of a stock hold. Resume creates the next window (CPD-10). Skip creates the order that follows the skipped one (CPD-09). Place order on reactivation creates the new `Scheduled` order (CPD-16). A flavour edit that saves in-stock lines clears a stock hold and returns the subscription to `Active` with no checkout (CPD-17). Commands do not lock, capture, or refund.

On each call, `project` does this:

- Drains queued delivery events. Dispatch follows a successful capture. A delivery confirmation opens the next `Scheduled` order from the standard order. A failure event on a `Dispatched` order refunds once, marks the order `Undelivered`, and sets `OnHold` (CPD-18). A confirmation after a pending cancel sets `Inactive` and creates no further order (CPD-15).
- When a `Scheduled` order has a paid line at stock 0, sets `OnHold` and does not capture (CPD-17).
- When the clock is past cut-off and the paid lines are in stock, locks the order, freezes the working copy, re-rates, and captures once (CPD-05, CPD-06). A decline sets `OnHold` and does not dispatch. When a paid line is out of stock at cut-off, it does not capture, and the following cycle retries the standard lines (CPD-17). The catalog defines that retry. This spec adds no order status for it.
- When `OnHold` has lasted 90 days with no correcting save, sets `Inactive` and does not capture (CPD-19).

While `Paused`, `project` creates nothing (CPD-10). While `OnHold` after a declined capture or a failed delivery, it creates no next `Scheduled` order (CPD-06, CPD-18).

The capture key is the delivery-order id. One attempt. A decline consumes it. Nothing retries that order. A new order from reactivation has a new id and its own attempt. The refund key is the delivery-order id. Refund runs only for a failure event on a `Dispatched` order, once, for the captured amount including tax. Cancel does not refund.

Running `project` again at the same instant, with an empty event queue, changes nothing.

Tests inject `Clock`. The simulator sets the clock, enqueues delivery events, and resets subscriptions, catalogue, stock, the outbox, and the clock. There is no live payment provider and no carrier integration.

### UI delivery

Server-rendered pages are the routes in the layout table. There is no shared component-library package. A slice is done only when its page is usable in a browser and its catalog criteria are covered by an automated acceptance test.

### Practices

These are the defaults agents follow. They are part of the architecture.

- **One Vite pipeline.** Do not add webpack, Turbopack, or a second bundler. Path aliases exist only in `vite.config.ts`, and TypeScript paths mirror them. Vite transpiles TypeScript and does not typecheck it, so `npm run check` runs `tsc --noEmit` before the tests.
- **Vitest uses those aliases.** Unit tests run with `vitest run` and the same resolve aliases as the app. They do not load the React Router dev plugin. Browser acceptance stays a separate step against `npm run start`. Vitest does not replace that browser pass.
- **The client bundle is public.** Only variables prefixed `VITE_` are visible to client code. This increment defines none, and the server requires none. A value that must stay secret is never given a `VITE_` name, and this increment has no such value.
- **The server graph stays on the server.** Modules under `domain/` and `server/` are imported only from loaders, actions, and server handlers. ESLint forbids those imports from client modules. A test fails if the client build contains either tree.
- **One composition root.** `web/server/composition.ts` exposes one function that, per process, constructs the ports and returns the same instances on later calls. Loaders and actions use it. `project` is reached only through it. A unit test builds a new root and does not touch the process singleton.
- **Forms post to actions.** Each customer command is a server-rendered form whose action runs on the server. The journey completes with client JavaScript disabled. Date choice is a native date control or radios. Quantity is a numeric field. A client stepper or calendar may enhance that control, and it still submits through the action.
- **The loader result is the page's data.** Do not add a client cache for subscription state.
- **Money is integer pence inside the domain.** The page formats GBP for `en-GB`. Decimal arithmetic stays out of the domain.

### CI for agents

CI is the merge gate. In `web/`, CI runs `npm ci` and then `npm run check`. Agents run that same `npm run check` locally. It is non-interactive: `tsc --noEmit`, lint, `vitest run`, then serial browser acceptance against the one production `npm run start` process. Acceptance calls the simulator reset between scenarios. The log names the failing slice.

The Constitution binds `web/` subject to the waiver in section 9. Complexity, CRAP, and mutation gates are not part of this command.

The workflow runs on pull request. Concurrency cancels a stale run on the same branch. The check job's permission is `contents: read`. Agents treat a red check as the task result and do not merge past it. This increment has no deploy job.

### Extensibility

A later increment may replace any in-memory adapter, or put a database behind the same ports, without changing domain rules. Hosting the subscription runtime elsewhere waits on that durable adapter. There is no plugin system for agent roles.

### Non-goals

This increment does not include a SPA, a public `/api` product, React Server Components, a second bundler, a live payment provider, 3-D Secure, a card wallet, carrier tracking, CRM delivery, authentication, a profile-management product, promo codes, a points ledger, cross-sell, carton returns, operator tools, a database, a deploy, or a secret in the repo or in agent context.

## 7. Non-Functional Requirements

- **Performance:** Each main page is one server render from the in-process domain. The browser does not assemble the dashboard or checkout from a client data-fetch waterfall. Dev and production share the Vite pipeline, so a transform that passes locally is the transform CI builds.
- **Observability:** Order snapshots and outbox entries are the audit trail. The simulator shows the clock and the queued delivery events. CI logs are the feedback agents act on, and a failing log names the slice.
- **Reliability:** Capture is idempotent per delivery order. Refund is idempotent per delivery order. `project` is safe to run twice at the same instant. The process is single-instance. Acceptance is serial, and each scenario starts from the simulator reset.
- **Security:** Card numbers are turned into a token before they are stored. The PAN is not stored. The fixture cookie is not an account system. The acceptance process is not a public host. This increment reads no secrets. A diff that adds an env file or a token fails the check.
- **Usability:** The adult-only notice is visible. Totals that are still estimates are labelled as estimates. The landing promise is the CPD-01 sentence. The local check command and the CI check command are the same.
- **Maintainability:** `Constitution.md` binds `web/` subject to the waiver in section 9. Domain code stays free of React Router and Vite imports. A slice is finished only when its page works in a browser and its catalog criteria pass in CI.

## 8. Future Roadmap (Post-MVP)

- The customer-profile product absorbs ship-to, phone, billing address, and the payment token. Locked orders keep the copies already taken.
- Platform authentication replaces the fixture cookie. The host seam still passes a customer id into the domain.
- Durable adapters replace the in-memory ones. A database behind the ports is the precondition for hosting the subscription runtime on Vercel.
- A live payment provider behind `PaymentCapture`. Capture remains at processing, before shipment.
- Real delivery events behind `DeliveryEvents`.
- Further markets as further `MarketPolicy` values. The UK reference market remains the only one in this increment.

Promo codes, the points ledger, cross-sell, operator tools, and carton returns stay out until a later spec adds them.

## 9. Assumptions & Constraints

- One machine runs one production process that holds subscription state. A restart clears it. The dev server may clear it on reload.
- The toolchain is Vite 8.4 or newer below 9, React Router 8 Framework Mode with server rendering, React 19, and Node.js 24.
- The fixture customer is already eligible and an adult. The fixture yields a customer id only.
- FAQ and terms copy in the catalog is a functional stand-in, version `cpd-gtc-2020-08`. It is not official PMI legal text.
- Agents implement one catalog slice at a time, in the catalog's Recommended order, and run `npm run check` in `web/` before they finish.
- Gherkin scenarios execute the catalog's acceptance criteria through the browser acceptance step. Where a feature file and the catalog disagree, the catalog wins and the feature file is corrected. The Go gherkin-runner in this repository is not the `web/` acceptance harness.
- **Constitution waiver for `web/`.** This paragraph is the documented override. Rule 2's claim that Gherkin is the behavior source of truth does not bind `web/`: the catalog is. Rule 3 (cyclomatic complexity and CRAP) and Rule 4 (mutation testing) do not bind `web/` until a TypeScript gate exists and this waiver is amended. Rule 1 still binds: tests are written before production code. Rule 5 still binds through the linter inside `npm run check`. The waiver covers `web/` only. The rest of the repository stays under `Constitution.md` unchanged.
- Agents do not deploy. They do not copy secrets into prompts, logs, handoff files, or commits.
- The human maintainer remains the authority who can override `Constitution.md` when that override is explicitly documented.

## 10. Release checks

- A fixture customer can complete CPD-01 in the browser with no login screen and no capture call.
- Each later slice passes its catalog acceptance tests in CI, in the catalog's recommended order, using the same `npm run check` an agent runs locally. Acceptance is serial against one production process.
- A second subscription cannot be created.
- Processing captures the catalogue price then in force, once, keyed by delivery-order id.
- Clearing state on process restart is expected, and the tests do not treat it as a defect.
- Merged work still passes the Constitution, including the `web/` waiver in section 9.
- No secret is committed.

---

**Approved by:** Peter Iliev  
**Next Review:** After CPD-01 is live in the browser and passing in CI.

This specification is the architecture source of truth for IQOSSubscriptions. Behavior acceptance criteria live in `features/subscriptions-vertical-slices.md`. Every feature complies with `Constitution.md` subject to the waiver in section 9, this spec, and that catalog. Where this spec and the catalog disagree on behavior, the catalog wins. Where they disagree on architecture, this spec wins.
