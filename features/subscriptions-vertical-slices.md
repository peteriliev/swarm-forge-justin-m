# Subscriptions — vertical slices

The toolbox calls this Consumables Premium Delivery. In this product it is a subscription. Use “subscription” in the domain, the pages, and agent prompts. Cite the toolbox name only when pointing at the PDF.

Derived from `CPD - Chapter 3 - Mechanics.pdf` (52 pages, August 2020 toolbox). This catalog is the build contract. On approval, save it unchanged to `features/subscriptions-vertical-slices.md`. No application code in that step.

## Decisions locked with the stakeholder

- Standalone web shop for subscriptions. Authentication, registration, age verification, and the customer-profile product are out of this increment. Every slice runs as an already-eligible customer supplied by a dev/test fixture (`customer id` only).
- Checkout still collects ship-to, phone, billing address, and payment token, because the subscription screens cannot function without them. Those fields are customer-profile data. This increment reads and writes them through a `CustomerProfile` port keyed by customer id. A later increment will own the profile and absorb this data. Do not build profile management now, and do not make the subscription aggregate the long-term owner of those fields. When an order locks, copy the profile values onto that order so a later profile edit cannot rewrite a shipment already in process.
- Reference market is frozen from the wireframes. Limits are named market settings. Tests use the numbers below.
- Where the mechanisms page (PDF p.9) and the wireframes disagree, the mechanisms page wins. Consequences are called out per slice.
- Out of the catalog entirely: cross-sell basket, IQOS CLUB points ledger, promo codes, CSC/retail/coach/LSP operator tools, carton returns, and the chapter 3.7 email/CRM program.
- In-app notifications stay, attached to the slice that triggers them. A message outbox records that a message would have been sent. Nothing is delivered to an inbox.

## System in brief

A subscription is a recurring shipment of HEETS and/or VEEV cartons to one nominated address. It is not tied to a device subscription. The shop shows an estimate. The price is the catalogue price in force when the order is processed, and the card or wallet is captured only then, before shipment. There is one subscription per customer. The customer can change the next open order, skip, reschedule, pause, cancel without a fee, and later reactivate by configuring again.

Journeys:

1. Subscribe: landing, configurator, checkout estimate, confirmation, active dashboard.
2. Steer the next delivery: reschedule, skip, edit items, edit frequency and dates, change address.
3. Stop and return: pause and resume, or cancel and reactivate through configurator and checkout.
4. Fulfill: cut-off locks the order, re-rate, capture, dispatch, delivery confirmation, or failure and recovery.
5. Look back: order history, details, help, terms.

## Reference market `uk-screenshot-2020`

| Setting | Value |
|---|---|
| Currency | GBP, format `£182.50` |
| Country | United Kingdom only |
| Types | HEETS and VEEV, both offered, step 1 shown |
| HEETS SKUs | Amber “Balanced and roasted”, Yellow “Mild and zesty”, Turquoise “Refreshing and cooling”. RSP £50.00 / carton. Commitment price £47.50 |
| VEEV SKU | Classic Auburn. RSP £20.00 / carton. Commitment price £18.00 |
| Bonus | IQOS cleaning sticks, qty 1, price £0, added by the system, not editable, not counted toward min/max |
| Monthly | minimum 2, maximum 5 paid cartons across types |
| Every 2 weeks | exactly 2 paid cartons |
| Shipping | £0 |
| Tax | £4.00 flat per order |
| Best price line | sum of (RSP − commitment price) for paid lines. Not a live price-match |
| Cut-off | 00:00 Europe/London, 7 days before the delivery window starts |
| Window | user picks a start date; window is that date through start+3 days |
| Reschedule | move the next window by at most 7 days either way; standard recurrence unchanged |
| Skip, monthly | 1 month or 2 months |
| Skip, bi-weekly | 2, 4, 6, or 8 weeks |
| Gap cap | next delivery date must be within 90 days of the previous delivery date |
| Card expiry warning | 30 days before the stored expiry |
| On-hold timeout | 90 days with no correcting action, then Inactive |
| Payment tokens | Visa, Mastercard, American Express, PayPal, Direct Debit (Sofort). Stored only. No live PSP |
| T&C version | `cpd-gtc-2020-08` |

Estimate math, matching the wireframe total: 2× Amber + 1× Yellow + 2× Classic Auburn = RSP £190.00, commitment −£11.50, subtotal £178.50, tax £4.00, shipping Free, estimated total £182.50.

Cleaning-sticks quantity is an opinion. The dashboard mock shows both `x1` and `x2`. The rule above is qty 1 always.

Tax is an opinion. £4.00 matches the mock and is not UK VAT. The setting exists so a later market can replace it.

## Architecture constraints (every slice)

- One web app. Server-rendered pages are enough. No SPA, no separate “API phase”, no shared component library slice.
- Domain in the middle: `Subscription`, `StandardOrder`, `DeliveryOrder`, `MarketPolicy`, `Money`. Past orders are immutable snapshots. Profile fields are not fields of `Subscription`.
- Ports, with in-memory adapters: `Clock`, `Catalogue`, `Stock`, `CustomerProfile`, `PaymentCapture`, `DeliveryEvents`, `MessageOutbox`. `CustomerProfile` holds ship-to, phone, billing address, and payment token for a customer id. The host passes `customer id`. There is no user table and no profile UI beyond the subscription checkout and My Details screens in this increment.
- Subscription statuses: `NoStatus`, `Active`, `Paused`, `OnHold`, `Inactive`. `Paused` is required by the mechanisms page and is missing from the four-state slide (p.31).
- Delivery order statuses shown to the customer: `Scheduled`, `Processing`, `Dispatched`, `Delivered`, `Cancelled`, `Undelivered`.
- A slice is done only when its page is usable in a browser and its rule is covered by an automated acceptance test. Do not merge a slice that only adds tables, only adds CSS, or only adds an email template.
- Official FAQ body, legal T&C body, content matrices, Confluence, and Miro are not in the PDF. Copy written for this catalog is a functional stand-in.

## Status and order rules (shared)

- `Scheduled`: open, before cut-off. Mutable.
- At cut-off the open order becomes `Processing`. It is locked. Later edits change the standard order and therefore the following cycle only.
- `Processing` re-rates from the catalogue and captures. Capture failure leaves the order unshipped and the subscription `OnHold`.
- Dispatch happens only after a successful capture. `Delivered` happens only after a delivery confirmation.
- Cancel or pause while the order is `Scheduled`: that order becomes `Cancelled` and no new order is created.
- Cancel or pause while the order is `Processing` or `Dispatched`: that order continues. Cancel takes effect after it is `Delivered`. Pause creates nothing further until resume.
- Resume from `Paused` does not open checkout. The next window is the next standard window after today.
- Reactivate from `Inactive` or from `OnHold` always re-runs the configurator (prefilled) and checkout. The subscription becomes `Active` only after the customer confirms. This follows the stakeholder ruling and is stricter than the p.32 arrow that returns `OnHold` to `Active` by editing details alone.

---

## CPD-01 — Subscribe and see the next delivery

**User story.** As an eligible customer, I want to set up a monthly HEETS delivery and see it on my dashboard, so that I know what is coming and what I am estimated to pay.

**What the user sees and does.**

- Opens the landing page. A short promise of regular delivery, and one call to action into the configurator. Adult-only notice is visible: these products are not risk-free and are addictive, for adult use only.
- Configurator, happy path only: HEETS selected, Once a month, Amber, 2 cartons, then a start date. The only start date offered is the next 1st of a month that is still at least 7 days away. The window is that date through the 4th. The page states that later deliveries use the same dates.
- Checkout: full name, phone, address lines, city, postcode, typed by hand. Card number is turned into a stored token (brand, last 4, expiry). Nothing is charged. Review shows frequency, start window, lines, cleaning sticks ×1 at Free, standard price, best-price commitment, subtotal, tax, shipping Free, and an **estimated** recurring total. Helper text says the estimate is today’s catalogue and the token will be charged before each shipment at the price then in force.
- Terms checkbox is required. Marketing opt-in is optional and stored. Place order.
- Confirmation: “Order confirmed”, a generated reference, the estimate, and a link to the dashboard. Outbox appends `subscription_confirmed`. An in-app confirmation is shown.
- Dashboard (`Active`): next window, cut-off date, the lines, the estimate breakdown, the adult-only notice. Edit, skip, and reschedule controls are not in this slice.

**Acceptance criteria.**

- A fixture customer with no subscription can finish this path without a login screen.
- Placing the order does not call the capture port.
- Dashboard cut-off for a 1 Jan window is 25 Dec, at 00:00 Europe/London.
- Estimated total for Amber ×2 is RSP £100.00, commitment −£5.00, subtotal £95.00, tax £4.00, shipping Free, estimate £99.00, plus a free cleaning-sticks line.
- Place order stays disabled until the terms box for `cpd-gtc-2020-08` is checked. The stored subscription records that version and the marketing choice.
- Refreshing the dashboard shows the same subscription.
- Missing name, phone, or postcode blocks checkout. The card field must yield a token or the customer stays on payment.

**UI references.** Journey p.10. Configurator steps 1–4, p.14 (only the HEETS / monthly / Amber / date path). Checkout steps 5–8, p.15, with the promo-code field omitted and the “first payment processed immediately” sentence replaced by the estimate wording. Dashboard regions 1, 2, 4, 6, 9 and the adult-only line, p.17. Header and footer are a subscription shell (name + adult notice), not the full IQOS.com chrome (regions A and B). Page titles say Subscription, not the toolbox’s longer name.

**Layers.** Web pages, subscription domain, customer-profile port, catalogue read, outbox, clock.

**Dependencies.** None. This is the walking skeleton.

**Notes.** The address and token written here go to `CustomerProfile`, and the new scheduled order stores a copy. Do not build the flavour grid, the bi-weekly option, or My Details here. Risk: agents will “helpfully” charge the card because the p.15 mock says so. Do not.

---

## CPD-02 — No subscription, and only one

**User story.** As a customer, I want a clear way in when I have no delivery, and a clear stop when I already have one, so that I do not create two subscriptions by mistake.

**What the user sees and does.**

- Fixture customer with no subscription opens the dashboard and sees a promo tile. The tile links to the landing page and then the configurator.
- Fixture customer who already has a subscription opens the configurator from the landing call to action and is told they already have a subscription, with a link to change the existing order. No second subscription is created. The PDF sentence says “Consumables Premium Delivery”; the page says “subscription”.

**Acceptance criteria.**

- `NoStatus` renders the promo tile and no price breakdown.
- Repeating CPD-01 while a subscription exists, in any status including `Inactive` and `Paused`, does not create another row.
- The message matches the intent of p.38: already set up; change the existing order if you want a change. Wording uses “subscription”.
- The landing page remains reachable.

**UI references.** Empty state, p.32. Unsuccessful-action copy, p.38.

**Layers.** Web, subscription lookup.

**Dependencies.** CPD-01.

**Notes.** “Change your order” can link to the dashboard even before later edit slices exist.

---

## CPD-03 — Mix types, flavours, and carton limits

**User story.** As a customer, I want to combine HEETS and VEEV flavours within the carton limits, so that the standing order matches what I actually use.

**What the user sees and does.**

- Step 1 offers HEETS and VEEV. At least one type is required.
- Step 3 lists the flavours of the selected types with a stepper. Running count is `n / 5 cartons max`. Monthly range is 2 to 5 paid cartons.
- Out-of-stock flavours are visible and cannot be added.
- The estimate updates as quantities change. Cleaning sticks stay at qty 1.
- The customer can complete checkout with a mix, including the wireframe mix of Amber ×2, Yellow ×1, Classic Auburn ×2.

**Acceptance criteria.**

- Zero types, or a type with zero cartons, blocks Next and explains that a selection is required (p.34).
- 1 carton blocks Next (minimum). 6 cartons block Next (maximum). The messages say a minimum and a maximum apply to the whole order (p.35).
- A flavour with stock 0 shows out of stock and is not selectable (p.35 and p.38).
- The wireframe mix estimates £182.50 as in the market table.
- Switching a type off removes its flavours from the draft.
- Turquoise can be selected. It uses the HEETS prices.

**UI references.** p.14 steps 1 and 3. Edit-order type cards, p.21. Validation copy, p.34–35 and p.38.

**Layers.** Web configurator, catalogue, stock port, pricing.

**Dependencies.** CPD-01.

**Notes.** Stock is fixture data. One flavour is zero for the test. Do not put the subscription on hold in this slice; that is CPD-17.

---

## CPD-04 — Deliver every two weeks

**User story.** As a customer, I want a two-week cadence, so that a smaller standing order arrives more often.

**What the user sees and does.**

- Frequency step offers Once a month (2–5 cartons) and Every 2 weeks (2 cartons only).
- Choosing every 2 weeks sets the paid-carton count to exactly 2 before the customer can continue.
- Date step says future deliveries repeat every two weeks from the chosen window.
- Dashboard and review say “Every 2 weeks” and show the estimate for that period.

**Acceptance criteria.**

- Monthly behaviour from CPD-01 and CPD-03 still works.
- Bi-weekly with 1 carton or with 3 cartons cannot be placed.
- Bi-weekly Amber ×2 estimates RSP £100.00, commitment −£5.00, subtotal £95.00, tax £4.00, total £99.00.
- The first window’s start plus 14 days is the following window. Cut-off is still 7 days before each window.

**UI references.** p.14 step 2. p.22 frequency cards (“Once a month / 2–5 cartons”, “Every 2 weeks / 2 cartons only”).

**Layers.** Web, market policy, subscription schedule.

**Dependencies.** CPD-03.

**Notes.** The rollout footnote says “monthly only at first”. The stakeholder froze the screenshot market, so both frequencies ship.

---

## CPD-05 — Cut-off locks the open order

**User story.** As a customer, I want the dashboard to tell me the last moment I can change the upcoming delivery, so that I am not surprised when it is already being processed.

**What the user sees and does.**

- While the clock is before cut-off, the next order is `Scheduled` and the dashboard says it can be edited until the cut-off date.
- When the clock passes cut-off, that order becomes `Processing`. The dashboard says it will not change. The estimate is still an estimate until CPD-06 rates it.
- No shipment and no capture happen in this slice.

**Acceptance criteria.**

- Window 1–4 Jan 2021 locks at 25 Dec 2020 00:00 Europe/London (p.17).
- A test clock set one minute before cut-off leaves the order `Scheduled`. One minute after, it is `Processing`.
- The locked order’s lines, address, and window cannot be mutated by domain commands introduced so far.
- The standard order remains stored for the next cycle.

**UI references.** Cut-off sentence, p.17 and p.20. Help hint that post-cut-off edits wait for the next cycle, p.29.

**Layers.** Web dashboard, clock port, order state.

**Dependencies.** CPD-01. Applies to bi-weekly orders too once CPD-04 exists; cover both if 04 is already in.

**Notes.** Later slices call this lock. Do not re-implement cut-off locally inside them.

---

## CPD-06 — Charge the catalogue price before shipment

**User story.** As a customer, I want to be charged the price in force when my delivery is processed, so that I pay the committed price then and not a price guessed at sign-up.

**What the user sees and does.**

- After cut-off, processing re-reads RSP and commitment prices, writes a price snapshot, and captures that amount on the stored token.
- On success the dashboard shows the captured total as the amount for this order, and the subscription stays `Active`. The order is paid and not yet dispatched.
- On decline the order is not shipped, the subscription becomes `OnHold`, and the customer sees: “Your payment was unsuccessful. To resume service, please update your payment details.” Outbox appends `payment_failed`.

**Acceptance criteria.**

- Capture is called once, for the commitment subtotal plus £4.00 tax plus £0 shipping. It is never called at sign-up.
- If the catalogue commitment price for Amber changes from £47.50 to £45.00 before processing, Amber ×2 captures £45.00 × 2 + £4.00 = £94.00, not the old estimate.
- A declined token does not create a shipment event. Retrying capture without a new token does not happen automatically.
- A second pass over an already-captured order does not capture again.

**UI references.** Mechanisms, p.9 (RSP at processing, fees captured before shipment). Conflicts with p.15 “first payment will be processed immediately”, which is rejected. Error copy, p.38.

**Layers.** Web status, pricing, capture port, outbox, order snapshot.

**Dependencies.** CPD-05.

**Notes.** The capture port is a fake that can be primed to approve or decline. Reactivate-after-decline is CPD-16, not this slice.

---

## CPD-07 — Dispatch and confirm delivery

**User story.** As a customer, I want to see when my order has left and when it has been delivered, so that I know the shipment is real.

**What the user sees and does.**

- A delivery-event port (driven in tests, and by a non-production simulator control) marks a paid order `Dispatched`.
- The customer sees a confirmation: “Your order has been taken, and your order is on its way to you. Expect delivery within the next 2–4 days.” Outbox appends `dispatched`.
- A later confirmation event marks it `Delivered`. There is no `Delivered` without that event.
- Dashboard then shows the following window as the next delivery, generated from the standard order, still as an estimate, status `Scheduled`, with its own cut-off.

**Acceptance criteria.**

- An unpaid or `OnHold` order cannot be dispatched.
- Dispatch without a prior successful capture is rejected.
- `Delivered` without a confirmation event is rejected.
- After delivery, exactly one next `Scheduled` order exists. Monthly rolls the same day-of-month window forward one month. Bi-weekly adds 14 days.
- The delivered order keeps the captured price snapshot.

**UI references.** Confirmation row “Order shipped & payment”, p.36. History statuses Scheduled and Delivered, p.27.

**Layers.** Web, delivery port, scheduler, outbox.

**Dependencies.** CPD-06.

**Notes.** No carrier name, tracking number, or label PDF. The spec does not give them.

---

## CPD-08 — Reschedule the next delivery by up to a week

**User story.** As a customer, I want to bring the next delivery forward or delay it by up to a week, so that it arrives when I am there, without changing my usual dates.

**What the user sees and does.**

- From the dashboard, before cut-off, the customer opens Reschedule or skip, chooses Reschedule, and picks a window whose start is within 7 days before or after the current start.
- Save updates the next order only. The standard recurrence is unchanged. Confirmation: “Your next delivery has been successfully rescheduled. Please see your revised dates below.”
- The calendar refuses dates outside that week and refuses the action after cut-off.

**Acceptance criteria.**

- Moving 1–4 Jan to 8–11 Jan succeeds. The February window stays 1–4 Feb.
- Moving by 8 days is rejected. The in-app error says the delivery has reached the maximum delay and the service must complete a delivery before another skip or reschedule (p.38, “Unable to reschedule/skip”), when the 90-day gap would also break. Inside 7 days and inside the 90-day gap, the save succeeds.
- After cut-off the control is unavailable and the processing order’s window does not change.
- Outbox appends `reschedule_confirmed`. A second reschedule of the same open order is allowed if it still sits inside the original week and before cut-off.
- Bi-weekly uses the same ±7 day rule.

**UI references.** p.20, panel 1 and the calendar. Confirmation copy, p.36.

**Layers.** Web, schedule rules, outbox.

**Dependencies.** CPD-05. Bi-weekly coverage also needs CPD-04.

**Notes.** Skip is a separate slice. Do not offer skip choices on this path except the link already drawn on p.20.

---

## CPD-09 — Skip within 90 days

**User story.** As a customer, I want to skip the next delivery for one or two periods, so that I do not receive cartons I will not use, and then have the service resume on its own.

**What the user sees and does.**

- Chooses Skip. Monthly choices are “1 month” and “2 months”, each showing the resume date. Bi-weekly choices are 2, 4, 6, and 8 weeks.
- The skipped occurrence is `Cancelled` (reason skip). The following order is `Scheduled` on the resume date. After the skipped gap, the usual cadence continues.
- Near the cap, the page warns and restricts choices. Past the cap, skip is refused.

**Acceptance criteria.**

- Monthly skip of 1 month from a 1–4 Jan window creates the next scheduled window at 1–4 Feb, and the one after at 1–4 Mar. Skip of 2 months resumes 1–4 Mar.
- The gap from the previous delivery date to the new date is never above 90 days. The warning copy matches p.37 (“only able to skip a maximum of 90 consecutive days” and the near-maximum reschedule note).
- The refusal copy matches p.38 (“delayed delivery for the maximum of 90 days”).
- Skip after cut-off is refused. Skip does not change flavour, quantity, or the standard day-of-month.
- Success copy matches p.36. Outbox appends `skip_confirmed`.
- Bi-weekly: a 2-week skip moves the next window by 14 days; an 8-week skip by 56 days; a choice that would pass 90 days is hidden.

**UI references.** p.20 panel 2. Footnote: bi-weekly skip from two to eight weeks. p.36–38 skip notifications.

**Layers.** Web, schedule, outbox.

**Dependencies.** CPD-05, CPD-04.

**Notes.** Skip is not pause. The subscription stays `Active`.

---

## CPD-10 — Pause and resume

**User story.** As a customer, I want to pause deliveries indefinitely and resume them later, so that I can stop shipments without cancelling the subscription.

**What the user sees and does.**

- My Details offers Pause. Confirming sets status `Paused`.
- If the open order is `Scheduled`, it becomes `Cancelled`. If it is `Processing` or `Dispatched`, it continues through delivery.
- No later order is created while paused. The dashboard badge says Paused and offers Resume.
- Resume sets `Active` and creates the next standard window after today. It does not open the configurator or checkout.

**Acceptance criteria.**

- Pause of a `Scheduled` order cancels that order and leaves no future `Scheduled` order.
- Pause of a `Processing` order does not cancel it and does not refund it.
- The scheduler, with the clock moved forward across several cycles, creates nothing while `Paused`.
- Resume does not call capture and does not ask for terms again.
- Outbox records `paused` and `resumed`.
- Pause is not offered when the status is `Inactive` or `OnHold`.

**UI references.** Mechanisms, p.9. No wireframe exists. Place Pause on My Details (p.28) beneath the payment block and above Cancel. Badge sits where p.17 shows Active.

**Layers.** Web, subscription state, scheduler, outbox.

**Dependencies.** CPD-05, CPD-06.

**Notes.** This status is a deliberate addition. Do not map pause onto skip or onto `Inactive`.

---

## CPD-11 — Change flavours and quantities

**User story.** As a customer, I want to change the flavours and carton counts of my standing order, so that future deliveries match my taste.

**What the user sees and does.**

- Dashboard Edit on the product list opens the type step, then the flavour step, prefilled. Frequency and the regular window are not on these screens.
- Saving replaces the standard order. Before cut-off, the `Scheduled` order’s lines change too. After cut-off, the `Processing` order is untouched and the new lines apply to the next cycle.
- Summary shows the new estimate. Success: “You have successfully changed your next and all future orders. Please see below for details.”

**Acceptance criteria.**

- The CPD-03 min, max, type, and out-of-stock rules apply.
- A post-cut-off edit leaves the processing snapshot unchanged and changes the standard order. The next order created by CPD-07 uses the new lines.
- A pre-cut-off edit changes both.
- Frequency and window fields are unchanged by this flow.
- Cleaning sticks remain qty 1.
- Outbox appends `order_changed`.

**UI references.** p.21. Success copy, p.36. “Change the order” also mentions address and dates on p.19; those stay in CPD-13 and CPD-08. This slice is type, flavour, and quantity only.

**Layers.** Web, standard order, scheduled order, outbox.

**Dependencies.** CPD-03, CPD-05.

**Notes.** Do not take payment on save.

---

## CPD-12 — Change frequency and regular dates

**User story.** As a customer, I want to change how often and on which dates my deliveries repeat, so that the standing schedule matches my month.

**What the user sees and does.**

- Edit on the frequency row opens the frequency choice, then a calendar for the new regular window.
- The customer must check terms again to save.
- If the current carton count is illegal for the new frequency, save is blocked and the customer is sent to adjust quantities. The two-week message is: “To proceed with a delivery frequency of every two weeks, you must reduce your order to a total of two cartons.”
- The new frequency and window become the standard. Before cut-off they also move the open order. After cut-off they apply next cycle.

**Acceptance criteria.**

- Monthly 5 cartons cannot become bi-weekly until the count is exactly 2.
- Bi-weekly 2 cartons can become monthly without a quantity change, and the customer may then raise the count up to 5 in the same flow.
- Terms unchecked blocks save.
- The following generated orders use the new cadence (14 days, or the same day-of-month window).
- Success copy matches p.36 for frequency and for regular dates. Outbox appends `frequency_changed` or `dates_changed`.
- The open processing order’s window does not move after cut-off.

**UI references.** p.22, including the terms checkbox. Error copy, p.38 “New frequency carton restrictions”. Indicator copy, p.37.

**Layers.** Web, market policy, schedule, standard order, outbox.

**Dependencies.** CPD-04, CPD-05, CPD-11.

**Notes.** Quantity repair reuses the CPD-11 flavour step. Do not fork a second configurator.

---

## CPD-13 — Change the delivery address

**User story.** As a customer, I want to change where the delivery goes, so that cartons arrive at the right place in the same country.

**What the user sees and does.**

- My Details shows the current delivery address and phone, with Change.
- The customer can type a new UK address or look up postcode `N5 3TW`, which fills “16 Ravensdale Road, London, N5 3TW” from the fake directory. Any other postcode is manual.
- A non-UK country is rejected.
- Before cut-off the open order’s ship-to updates. A processing or dispatched order keeps the ship-to copied onto it. The customer profile updates in both cases.
- Success: “You have successfully changed your address or contact details.”

**Acceptance criteria.**

- Empty postcode or empty line 1 is rejected.
- An address with country other than United Kingdom is rejected.
- Lookup of `N5 3TW` fills the wireframe address. Lookup of an unknown postcode explains that the address must be entered by hand and does not clear typed fields.
- Processing order address is stable across the change. The next scheduled order uses the new address.
- Outbox appends `address_changed`.

**UI references.** Address step, p.15. My Details block (a), p.28. Same-country footnote, p.19.

**Layers.** Web, customer-profile port, open order, postcode port, outbox.

**Dependencies.** CPD-05.

**Notes.** One ship-to on the customer profile, not a private subscription address and not an address book. The profile product itself is a later increment. The p.15 age-verification callout is omitted with authentication.

---

## CPD-14 — Replace the payment token and billing address

**User story.** As a customer, I want to store a different way to pay and a billing address, so that the next processing charge uses the new details.

**What the user sees and does.**

- My Details shows the current method (brand, last 4, expiry) and billing address, each with Change.
- The customer can replace the token with a card (Visa, Mastercard, or American Express), PayPal, or Direct Debit (Sofort). Replacing or removing is allowed. Removing the last token is refused while the subscription is `Active`, `Paused`, or `OnHold`.
- Billing address is a UK address, same validation as CPD-13, without the postcode directory.
- No capture occurs on save. The next CPD-06 capture uses the new token.
- When the clock is inside 30 days of card expiry and the subscription is `Active`, the dashboard shows: “Your payment card is due to expire soon. Please update your payment details.”

**Acceptance criteria.**

- Each of the five method types can be stored and is shown on My Details.
- Save does not call capture.
- After replacement, a primed capture (CPD-06) receives the new token id.
- The expiry warning appears at 30 days and disappears after a token with a later expiry is saved. PayPal and Direct Debit do not show a card-expiry warning.
- Success copy matches p.36. Outbox appends `payment_changed`.
- The promo-code box from p.15 is absent.

**UI references.** Payment step, p.15. My Details (b) and (c), p.28. Expiry notice, p.37.

**Layers.** Web, customer-profile port, outbox, clock.

**Dependencies.** CPD-01. Capture assertion also needs CPD-06.

**Notes.** Tokens are fake and live on the customer profile. Do not integrate a payment service provider. Do not build a wallet or a saved-card list beyond the single token these screens show.

---

## CPD-15 — Cancel without a fee

**User story.** As a customer, I want to cancel at any time without a fee, so that I am not held in the subscription.

**What the user sees and does.**

- Cancel from My Details. Confirm: “Are you sure you’d like to cancel?” with “Yes, please cancel” and “No, keep my Premium Delivery”.
- Yes: if the order is `Scheduled`, it becomes `Cancelled` and the subscription is `Inactive` immediately. If the order is `Processing` or `Dispatched`, it continues, the subscription shows that cancellation is pending, and it becomes `Inactive` when that order reaches `Delivered`.
- Done screen: “Your Premium Delivery has been cancelled” and links “My account” and “Cancelled in error? Reactivate”.
- No fee is charged. No refund is issued for an order that is already captured.

**Acceptance criteria.**

- No capture call is made by the cancel command itself.
- A scheduled order does not proceed to processing after cancel.
- A processing order still captures if not already captured, still ships, and the subscription flips to `Inactive` only on `Delivered`. No further order is generated.
- The customer can abandon the confirm step and remain `Active`.
- Outbox appends `cancelled` once.
- IQOS CLUB points are not mentioned and not modified.

**UI references.** p.23. Mechanisms, p.9. Pending-versus-open rule is from p.9, which overrides a mock that looks instantaneous.

**Layers.** Web, subscription state, order state, outbox.

**Dependencies.** CPD-05, CPD-06, CPD-07.

**Notes.** The reactivate link is visible here and works in CPD-16.

---

## CPD-16 — Reactivate by configuring again

**User story.** As a customer who cancelled or whose delivery is on hold, I want to confirm a configuration and checkout again, so that deliveries start under rules I have just accepted.

**What the user sees and does.**

- From `Inactive` or `OnHold`, Reactivate opens the configurator prefilled with the last standard order, then the full checkout (address, token, estimate, terms).
- The subscription becomes `Active` only after Place order. A new `Scheduled` order is created. The old cancelled or failed order is left in history.
- Confirmation says the order was reactivated and names the customer email from the fixture only as display text. Outbox appends `reactivated`. Nothing is sent.

**Acceptance criteria.**

- Place order is required. Closing the configurator early leaves the previous status unchanged.
- Terms must be accepted again, even if the same version was accepted before.
- Capture is not called at reactivation. The new order waits for its own cut-off.
- An `Active` or `Paused` customer does not see this flow. `Paused` uses Resume (CPD-10).
- A customer who changes flavours during reactivation stores that selection as the new standard order.
- The p.24 one-tap “Order reactivated” result is the confirmation after checkout, not a bypass of checkout.

**UI references.** Text on p.24 (configurator, then reactivated). Confirmation layout, p.24. State arrow, p.32. Stakeholder override: On hold uses this same path, not the shorter p.32 “update details” arrow.

**Layers.** Web, reuse of CPD-01 checkout, subscription state, outbox.

**Dependencies.** CPD-03, CPD-15. On-hold entry also needs CPD-06 or CPD-17 or CPD-18.

**Notes.** Do not invent a second pricing rule for the reactivated order.

---

## CPD-17 — Hold when a chosen flavour is out of stock

**User story.** As a customer, I want to be told that a flavour in my next delivery is out of stock before the cut-off, so that I can switch or wait.

**What the user sees and does.**

- Before cut-off, if any paid line has stock 0, the subscription becomes `OnHold` and the order stays uncaptured.
- Notice names the flavour: “Yellow HEETs are currently out of stock and your order can’t be delivered. You can keep the same items for your next delivery, or choose another flavour.”
- The customer can open the flavour editor and replace the line. A valid in-stock selection returns the subscription to `Active` and clears the hold on that order.
- Waiting leaves the order unprocessed. The cut-off does not capture an out-of-stock order.

**Acceptance criteria.**

- Amber in stock and Yellow at 0, with Yellow on the order, produces `OnHold` and no capture call.
- Replacing Yellow with Turquoise before cut-off returns `Active`, and the order can later follow CPD-05 and CPD-06.
- The out-of-stock flavour remains unselectable in the editor (CPD-03 rule).
- Outbox appends `out_of_stock` once per held order, not on every page view.
- A flavour that is in stock at cut-off does not hold the subscription.

**UI references.** p.32 state table. p.37 out-of-stock action notice. p.38 out-of-stock error.

**Layers.** Web, stock port, subscription state, scheduler guard, outbox.

**Dependencies.** CPD-03, CPD-05, CPD-11.

**Notes.** “Keep the same items for your next delivery” means the hold skips processing for this cycle and the standard lines are retried on the following cycle if the customer does nothing. If stock is still 0 on that later cycle, the new order is held again.

---

## CPD-18 — Failed delivery, refund, and recovery

**User story.** As a customer whose shipment did not arrive, I want it refunded and the service paused for my correction, so that I can fix the address or payment and start again.

**What the user sees and does.**

- A delivery-failure event on a `Dispatched` order marks it `Undelivered`, asks the capture port to refund the captured amount, and sets the subscription `OnHold`.
- Notice: “Your delivery was unsuccessful. It has been cancelled and refunded. To resume service, please review and update your delivery information below.”
- The customer updates address or payment if they wish, then must pass through CPD-16 reactivation before status is `Active`.

**Acceptance criteria.**

- Refund is called once, for the captured amount, including tax. A second failure event does not refund again.
- The order never becomes `Delivered` after this event.
- No next `Scheduled` order is created while `OnHold`.
- Reactivation (CPD-16) is the only way back to `Active`.
- Outbox appends `delivery_failed`.
- A failure event for an order that is not `Dispatched` is rejected.

**UI references.** p.32. Error copy, p.38.

**Layers.** Web, delivery port, refund on the capture port, subscription state, outbox.

**Dependencies.** CPD-07, CPD-13, CPD-14, CPD-16.

**Notes.** Unopened-carton returns and “customer has quit” are market practice in a footnote (p.23) and are out of scope.

---

## CPD-19 — On hold ends after 90 days of inaction

**User story.** As a customer who does not fix a held delivery, I want the subscription to become inactive after three months, so that charges and shipments do not linger.

**What the user sees and does.**

- If status stays `OnHold` for 90 days with no correcting save, it becomes `Inactive`.
- The dashboard offers Reactivate (CPD-16). It no longer offers the hold-only editor as the way back.
- A correcting action before day 90 (a valid flavour save, or entering reactivation checkout and confirming) avoids the timeout.

**Acceptance criteria.**

- Clock at day 89 leaves `OnHold`. Clock at day 90 moves to `Inactive` and writes no capture.
- A flavour replacement that clears the hold at day 89 leaves the later timeout untriggered.
- The transition happens once. Outbox appends `hold_expired`.
- `Paused` and `Active` are not expired by this rule.

**UI references.** p.32, “No change for more than 3 months”.

**Layers.** Web, clock, subscription state, outbox.

**Dependencies.** CPD-17 or CPD-06, and CPD-16.

**Notes.** 90 days, not three calendar month-ends. Say so in the help answer.

---

## CPD-20 — Order history

**User story.** As a customer, I want a list of my subscription orders and the ability to open each one, so that I can check what I was charged and what arrived.

**What the user sees and does.**

- Order history lists only this subscription’s orders, newest first, including the next `Scheduled` order.
- Each row shows the window date, status, and total. Expanding a row shows lines, quantities, RSP, commitment, tax, shipping, and the snapshot total. Scheduled rows show the current estimate and are labelled as estimates. Captured rows show the captured snapshot.
- The first view shows eight rows. Load more reveals the rest.

**Acceptance criteria.**

- An order from any other product is not listed, because no other product exists. A cancelled skip and an undelivered order do appear, with those statuses.
- Sort is by window start, descending.
- Load more is absent when there are eight or fewer orders.
- Prices on a delivered row do not change if the catalogue later changes.
- The empty subscription (CPD-02) has no history tab contents other than a line that there are no deliveries yet.

**UI references.** p.27. Slider tabs, p.26.

**Layers.** Web, order snapshots.

**Dependencies.** CPD-07. Richer statuses appear as CPD-09, CPD-15, and CPD-18 exist; the list must not hide them.

**Notes.** Do not add invoices, a payment-attempt log, or CSV export. The channel matrix mentions invoices; the consumer screens do not.

---

## CPD-21 — Help and the terms page

**User story.** As a customer, I want the common questions and the terms in the dashboard, so that I can check a rule without leaving the subscription.

**What the user sees and does.**

- Help has three accordions: Managing my account, Delivery, Pricing and payment, with the questions listed on p.29.
- Answers state the rules in this catalog, in plain sentences. They are marked in the source as stand-in copy, not as the missing official FAQ.
- The page ends with Cancel (same flow as CPD-15), a link to the terms page, and a support link to a page that says support is not connected in this increment.
- The terms page lists the 15 headings from p.40 and, under each, one short paragraph of the rule we actually implement. The page shows version `cpd-gtc-2020-08`.

**Acceptance criteria.**

- Every question on p.29 is present and expands.
- “How much does delivery cost?” answers Free. “How often do I pay?” answers before each shipment, at the catalogue price then in force, not at sign-up. “Is there a fixed commitment period?” answers no. “How do I cancel?” describes the open-versus-processing rule.
- “Can I track my order?” describes dashboard and history statuses and does not promise a carrier tracking number.
- The terms checkbox in checkout and in CPD-12 links to this page.
- Cancel on the help page is the same command as My Details.

**UI references.** p.29. Terms contents, p.40. The answer body and the legal body are not in the PDF.

**Layers.** Web content, link to cancel.

**Dependencies.** CPD-15, CPD-12. Answers must match the slices that are already in. Write the answers against the full rule set in this catalog, not against a partial build.

**Notes.** Do not scrape or invent PMI legal text. Keep the stand-in short.

---

## Recommended order

Start with the walking skeleton, then the fulfillment spine, then management. Each step is releasable on its own.

1. CPD-01 Walking skeleton.
2. CPD-02 Empty state and single subscription.
3. CPD-03 Mixed cartons and validation.
4. CPD-04 Bi-weekly.
5. CPD-05 Cut-off lock.
6. CPD-06 Capture at the processing price.
7. CPD-07 Dispatch and delivery confirmation.
8. CPD-08 Reschedule.
9. CPD-09 Skip.
10. CPD-11 Edit items.
11. CPD-12 Edit frequency and dates.
12. CPD-13 Address.
13. CPD-14 Payment token and billing address.
14. CPD-10 Pause and resume.
15. CPD-15 Cancel.
16. CPD-16 Reactivate.
17. CPD-17 Out-of-stock hold.
18. CPD-18 Failed delivery and refund.
19. CPD-19 On-hold timeout.
20. CPD-20 History.
21. CPD-21 Help and terms.

CPD-10 sits after address and payment only because My Details is then a real page. It can move earlier if the pause control is allowed to live on the dashboard banner first.

## Ambiguities and disagreements

These are resolved above. They are recorded so an agent does not “fix” them back toward the mock.

- **When money moves.** p.9 says price is set at processing and captured before shipment. p.15 says the first payment is taken immediately. Resolved: estimate at checkout, capture after cut-off, never at sign-up.
- **Pause.** p.9 requires pause and resume. The dashboard wireframes only show skip. Resolved: `Paused` is its own status. There is no mock for it.
- **Reactivate.** p.24 text sends the customer through the configurator. The same page’s button looks one-tap. p.32 sends `OnHold` back to `Active` after a details edit, but `Inactive` through checkout. Resolved: every Reactivate, including after a hold, re-runs configurator and checkout. Resume from pause does not.
- **“Change the order”.** p.19 bundles flavours, quantities, address, and dates. p.21 changes only type, flavour, and quantity. Resolved: three slices, three controls.
- **Edit is “next” and also “all future”.** p.21 says both. Resolved: before cut-off, next and future; after cut-off, future only. The success sentence from p.36 is still used.
- **Best price.** The mock shows −£11.50 and marketing copy about the best price on the site. No formula is defined. Resolved: per-SKU commitment price in the market table.
- **Tax.** £4.00 matches the mock and is not a credible VAT amount. Resolved: flat market setting.
- **Cleaning sticks.** Shown as a free bonus at qty 1 and qty 2 with no rule. Resolved: always qty 1, not editable, outside the carton cap.
- **Promo code.** The field is on p.15 and nowhere in the rules. Omitted.
- **Marketing checkbox.** On p.15. Stored. No message is sent, because CRM is out.
- **Age check and “you must be the recipient”.** On p.15. Omitted with authentication and customer management.
- **IQOS CLUB points boost.** p.9. Omitted. Points are not displayed and not forfeited on cancel.
- **Cross-sell.** p.9 says not available. Omitted. Cleaning sticks are a bonus line, not a cross-sell.
- **90-day skip versus “two months”.** Both appear. Resolved: the choices are the mock’s choices, and any choice that would exceed 90 days is removed.
- **Cut-off clock.** The mock shows 25 Dec for a 1–4 Jan window and does not state the hour. Resolved: 7 days before window start, 00:00 Europe/London.
- **Three months on hold.** Resolved as 90 days.
- **Tracking.** Help asks “Can I track my order?” No tracking UI exists. Resolved: status only.
- **Invoices.** The channel matrix (p.43) lists invoices. The consumer screens do not. Omitted.
- **Returns of unopened cartons, and cancel-because-quit.** Footnote on p.23. Omitted.
- **Channels.** Call centre, stores, coaches, trade, and the logistics provider have no operator UI in this catalog. Delivery and payment exist only as ports.
- **Landing, FAQ, and T&C copy.** The PDF points at content matrices and a T&C master that are not in the file. Stand-in copy is in CPD-01 and CPD-21.
- **Full IQOS.com header, footer, and shop chrome.** Described as standard and not specified. A plain subscription shell is enough.
- **One-tap payment brands and 3-D Secure.** Not specified. A stored token on the customer profile is enough.
- **Name.** The PDF says Consumables Premium Delivery. This catalog says subscription. They are the same thing. Do not also model a second “device subscription”; p.9 says this service is not linked to one.
- **Profile ownership.** Ship-to, phone, billing address, and payment token are collected here and will move into the customer profile in a later increment. This increment already stores them behind `CustomerProfile` so that move does not rewrite subscription rules. Profile screens, multiple addresses, and a saved-card wallet are not in these slices.

## How to hand a slice to an agent

Give the agent this file, the slice id, and the sentence: “Implement only this slice. Call it a subscription. The customer fixture is already authenticated. Address and payment go through the customer-profile port, which a later increment will own. Do not add the out-of-scope list. Where this file and the PDF mock disagree, follow this file.” Ask it to demonstrate the acceptance criteria in a browser and with an automated test before it starts the next slice.
