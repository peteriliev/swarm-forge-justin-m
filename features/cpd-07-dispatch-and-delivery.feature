# CPD-07 — Dispatch and confirm delivery
# Behavior source: features/subscriptions-vertical-slices.md (CPD-07).
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z. Cut-off is 2020-12-25T00:00:00.000Z.
# After the clock passes cut-off the order is Processing and, with an approving payment, Paid (CPD-06).
# Delivery events are driven through the non-production seam POST /__test/delivery (form: event = dispatch | delivered).
# A refused event answers HTTP 409 and changes nothing. An accepted event answers 204.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Dispatch and confirm delivery
  A paid order is dispatched by a delivery event and delivered by a later confirmation event.
  After delivery exactly one next Scheduled order exists.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: A paid order is dispatched and the customer is told
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the delivery event "dispatch" is sent
    And I reload the dashboard
    Then I see "Order status: Dispatched"
    And I see "Your order has been taken, and your order is on its way to you. Expect delivery within the next 2–4 days."
    And I see "Amount charged: £99.00"
    And the outbox includes "dispatched"
    And the shipment event count is "1"
    And the stored status is "Active"

  Scenario: An order that has not been paid cannot be dispatched
    Given I have an active subscription
    And the clock is "2020-12-24T23:59:00.000Z"
    When I open the dashboard
    Then the delivery event "dispatch" is refused
    And the shipment event count is "0"
    And I do not see "on its way to you"
    And the open order status is "Scheduled"

  Scenario: An order on hold after a declined payment cannot be dispatched
    Given I have an active subscription
    And the payment is primed to "decline"
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then the stored status is "OnHold"
    And the delivery event "dispatch" is refused
    And the shipment event count is "0"
    And the outbox does not include "dispatched"

  Scenario: Delivery cannot be confirmed before dispatch
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then the delivery event "delivered" is refused
    And the open order status is "Processing"
    And the stored orders are "Processing"

  Scenario: Confirming delivery schedules exactly one next monthly order
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then the stored orders are "Delivered, Scheduled"
    And the delivered order keeps the price snapshot total "9900"
    And I see "Order status: Scheduled"
    And I see "1 Feb 2021 through 4 Feb 2021"
    And I see "25 Jan 2021 at 00:00"
    And I see "Estimated total"
    And I see "£99.00"
    And I do not see "Amount charged"
    And I do not see "on its way to you"
    And the capture count is "1"

  Scenario: Confirming delivery schedules the next bi-weekly order 14 days later
    Given I have an active subscription every 2 weeks
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then the stored orders are "Delivered, Scheduled"
    And I see "Every 2 weeks"
    And I see "15 Jan 2021 through 18 Jan 2021"
    And I see "8 Jan 2021 at 00:00"
    And I see "£99.00"

  Scenario: A repeated event is refused and creates no second next order
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the delivery event "dispatch" is sent
    Then the delivery event "dispatch" is refused
    When the delivery event "delivered" is sent
    Then the delivery event "delivered" is refused
    And the stored orders are "Delivered, Scheduled"
    And the shipment event count is "1"
