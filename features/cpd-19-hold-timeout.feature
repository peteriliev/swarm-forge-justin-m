# CPD-19 — On hold ends after 90 days of inaction
# Behavior source: features/subscriptions-vertical-slices.md (CPD-19). PDF p.32, "No change for more than 3 months".
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z: monthly, Amber x2, first window
# 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00 (Europe/London).
# A declined payment holds the subscription at the first projection after the cut-off. With the clock at
# 2020-12-25T00:01:00.000Z the hold starts on the London date 2020-12-25: day 89 is 2021-03-24 and day 90 is
# 2021-03-25. Days are London calendar days, not 24-hour blocks and not calendar month-ends.
# "I have a declined payment hold" subscribes, primes the payment to decline, moves the clock to
# 2020-12-25T00:01:00.000Z and opens the dashboard, which leaves the subscription OnHold.
# At day 90 an OnHold subscription becomes Inactive, any order it still has open is cancelled (reason hold_expired),
# nothing is captured, and the outbox gets hold_expired once. A correcting action (a flavour save that releases a
# stock hold, or a confirmed reactivation) ends the hold, so no timeout follows. Paused and Active never expire.
# The observe seam adds "Hold started": the London date (yyyy-mm-dd) the current hold began, or none.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: On hold ends after 90 days of inaction
  A subscription that stays on hold for 90 days becomes inactive so charges and shipments do not linger.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: Day 89 leaves the hold and day 90 makes the subscription Inactive without a capture
    Given I have a declined payment hold
    Then the stored status is "OnHold"
    And the hold started is "2020-12-25"
    And the capture count is "1"
    When the clock is "2021-03-24T23:59:00.000Z"
    And I open the dashboard
    Then the stored status is "OnHold"
    And the outbox does not include "hold_expired"
    When the clock is "2021-03-25T00:00:00.000Z"
    And I open the dashboard
    Then the stored status is "Inactive"
    And the stored orders are "Cancelled"
    And the cancelled order reason is "hold_expired"
    And the open order status is "none"
    And the hold started is "none"
    And the capture count is "1"
    And the outbox count of "hold_expired" is "1"
    And I see "Your subscription became inactive after 90 days on hold. Reactivate to start your deliveries again."
    And I see "Reactivate"
    And I do not see "Edit order"
    And I do not see "Your Premium Delivery has been cancelled"

  Scenario: The transition happens once
    Given I have a declined payment hold
    When the clock is "2021-03-25T00:00:00.000Z"
    And I open the dashboard
    And I reload the dashboard
    And the clock is "2021-09-01T00:00:00.000Z"
    And I open the dashboard
    Then the stored status is "Inactive"
    And the outbox count of "hold_expired" is "1"
    And the capture count is "1"

  Scenario: A flavour replacement that clears a stock hold on day 89 avoids the timeout
    Given I have an active subscription with Amber and Yellow
    And the stock of "Yellow" is "0"
    When I open the dashboard
    Then the stored status is "OnHold"
    And the hold started is "2020-12-01"
    When the clock is "2021-02-28T12:00:00.000Z"
    And I open the dashboard
    Then the stored status is "OnHold"
    And the hold started is "2020-12-01"
    When I follow "Edit order"
    And I continue
    And I set "Turquoise" cartons to "1"
    And I save the order changes
    Then the stored status is "Active"
    And the hold started is "none"
    When the clock is "2021-03-01T12:00:00.000Z"
    And I open the dashboard
    Then the stored status is "Active"
    And the outbox does not include "hold_expired"

  Scenario: Confirming a reactivation on day 89 avoids the timeout
    Given I have a declined payment hold
    When the clock is "2021-03-24T23:59:00.000Z"
    And the payment is primed to "approve"
    And I open the dashboard
    And I follow "Reactivate"
    And I continue
    And I continue
    And I continue
    And I reach the review with the example details
    And I accept the terms "cpd-gtc-2020-08"
    And I place the order
    Then I see "Order reactivated"
    And the stored status is "Active"
    And the hold started is "none"
    When the clock is "2021-03-25T00:01:00.000Z"
    And I open the dashboard
    Then the stored status is "Active"
    And I see "Order status: Processing"
    And the outbox does not include "hold_expired"

  Scenario: A hold with no recorded start is timed from the first time it is seen
    Given I have an active subscription
    And the subscription status is "OnHold"
    When I open the dashboard
    Then the hold started is "2020-12-01"
    When the clock is "2021-02-28T12:00:00.000Z"
    And I open the dashboard
    Then the stored status is "OnHold"
    When the clock is "2021-03-01T12:00:00.000Z"
    And I open the dashboard
    Then the stored status is "Inactive"
    And the outbox count of "hold_expired" is "1"

  Scenario: A Paused subscription is never expired by the hold rule
    Given I have an active subscription
    When I open the pause page
    And I confirm the pause
    And the clock is "2021-09-01T00:00:00.000Z"
    And I open the dashboard
    Then the stored status is "Paused"
    And the hold started is "none"
    And the outbox does not include "hold_expired"

  Scenario: An Active subscription is never expired by the hold rule
    Given I have an active subscription
    When the clock is "2021-09-01T00:00:00.000Z"
    And I open the dashboard
    Then the stored status is "Active"
    And the outbox does not include "hold_expired"
