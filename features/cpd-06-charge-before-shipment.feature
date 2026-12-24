# CPD-06 — Charge the catalogue price before shipment
# Behavior source: features/subscriptions-vertical-slices.md (CPD-06).
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z. Cut-off is 2020-12-25T00:00:00.000Z.
# Processing runs from the injected clock when a page is read: re-rate from the catalogue, write a
# price snapshot, capture once on the stored token. Sign-up never captures.
# The payment port is primed with /__test/capture (approve or decline). Prices are changed with
# /__test/catalogue (sku, rspPence, commitmentPence). Pence amounts below are integers.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Charge the catalogue price before shipment
  After the cut-off the shop re-reads catalogue prices and captures the amount in force
  on the stored token. A decline puts the subscription on hold. Nothing ships in this slice.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: Sign-up and the days before cut-off never capture
    Given I have an active subscription
    And the clock is "2020-12-24T23:59:00.000Z"
    When I open the dashboard
    Then the capture count is "0"
    And I see "Estimated total"
    And I do not see "Amount charged"

  Scenario: A successful capture charges the catalogue price and the subscription stays Active
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then the capture count is "1"
    And the last captured amount is "9900"
    And I see "Payment: Paid"
    And I see "Amount charged: £99.00"
    And I see "Order status: Processing"
    And I do not see "Estimated total"
    And I do not see "payment was unsuccessful"
    And the stored status is "Active"
    And the shipment event count is "0"

  Scenario: A price change before processing is charged instead of the estimate
    Given I have an active subscription
    And the catalogue price of "heets-amber" is "5000" RSP and "4500" commitment
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then the capture count is "1"
    And the last captured amount is "9400"
    And I see "Amount charged: £94.00"
    And I see "Standard price"
    And I see "£100.00"
    And I see "−£10.00"
    And I see "£90.00"
    And I see "£4.00"

  Scenario: A declined token puts the subscription on hold and ships nothing
    Given I have an active subscription
    And the payment is primed to "decline"
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then I see "Your payment was unsuccessful. To resume service, please update your payment details."
    And the stored status is "OnHold"
    And I see "Payment: Declined"
    And I do not see "Amount charged"
    And the outbox includes "payment_failed"
    And the capture count is "1"
    And the shipment event count is "0"

  Scenario: A declined capture is not retried automatically
    Given I have an active subscription
    And the payment is primed to "decline"
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the payment is primed to "approve"
    And the clock is "2020-12-26T00:00:00.000Z"
    And I reload the dashboard
    Then the capture count is "1"
    And the stored status is "OnHold"
    And I see "Payment: Declined"

  Scenario: A second pass over a captured order does not capture again
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the clock is "2020-12-26T00:00:00.000Z"
    And I reload the dashboard
    And I reload the dashboard
    Then the capture count is "1"
    And I see "Amount charged: £99.00"

  Scenario: A bi-weekly order is charged once at its cut-off
    Given I have an active subscription every 2 weeks
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then I see "Every 2 weeks"
    And the capture count is "1"
    And the last captured amount is "9900"
    And I see "Amount charged: £99.00"
