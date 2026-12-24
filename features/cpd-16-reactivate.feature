# CPD-16 — Reactivate by configuring again
# Behavior source: features/subscriptions-vertical-slices.md (CPD-16). PDF p.24 and p.32; the stakeholder ruling
# sends OnHold through this same path.
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z: monthly, Amber x2, first window
# 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00 (Europe/London).
# Flow: dashboard link "Cancelled in error? Reactivate" (Inactive) or "Reactivate" (OnHold) -> /reactivate -> the
#   CPD-03 configurator prefilled from the last standard order (type, frequency, items, date) -> checkout details
#   (re-entered, nothing prefilled) -> card (re-entered) -> review with terms -> "Place order" -> /confirmation/:reference.
# The subscription becomes Active only after Place order. Terms must be accepted again. Nothing is captured.
# Any order of the subscription still open (Scheduled, or a declined Processing one) is cancelled with reason
# reactivate; delivered and earlier cancelled orders stay in history. The new Scheduled order waits for its own cut-off.
# The shop sends nothing. "I reach the review with the example details" fills the CPD-01 delivery details and card
# and continues until the review page is open.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Reactivate by configuring again
  A customer whose subscription is cancelled or on hold confirms a configuration and checkout again.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: Reactivating a cancelled subscription runs the configurator and checkout again
    Given I have an active subscription
    When I open the cancel page
    And I confirm the cancellation
    And I follow "Cancelled in error? Reactivate"
    Then the product type "HEETS" is checked
    And the stored status is "Inactive"
    When I continue
    Then I see "Once a month"
    When I continue
    Then the field "Amber cartons" is "2"
    When I continue
    Then the only start date offered is "1 Jan 2021"
    When I reach the review with the example details
    And I place the order
    Then I see "Accept the terms to place the order."
    And the stored status is "Inactive"
    And the stored orders are "Cancelled"
    When I accept the terms "cpd-gtc-2020-08"
    And I place the order
    Then I see "Order reactivated"
    And I see "Your subscription has been reactivated."
    And I see "A confirmation would be sent to cust-amber@example.com."
    And the stored status is "Active"
    And the stored orders are "Cancelled, Scheduled"
    And the outbox count of "reactivated" is "1"
    And the outbox count of "subscription_confirmed" is "1"
    And the capture count is "0"
    When I follow "Go to your dashboard"
    Then I see "Active"
    And I see "Order status: Scheduled"
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I do not see "Cancelled in error? Reactivate"
    When the clock is "2020-12-25T00:01:00.000Z"
    And I open the dashboard
    Then I see "Order status: Processing"
    And the capture count is "1"

  Scenario: Leaving the flow early changes nothing
    Given I have an active subscription
    When I open the cancel page
    And I confirm the cancellation
    And I follow "Cancelled in error? Reactivate"
    And I continue
    And I continue
    And I continue
    And I reach the review with the example details
    And I open the dashboard
    Then I see "Inactive"
    And I see "Cancelled in error? Reactivate"
    And the stored status is "Inactive"
    And the stored orders are "Cancelled"
    And the outbox does not include "reactivated"
    And the capture count is "0"

  Scenario: Changing the flavours stores the selection as the new standard order
    Given I have an active subscription
    When I open the cancel page
    And I confirm the cancellation
    And I follow "Cancelled in error? Reactivate"
    And I continue
    And I continue
    And I set "Amber" cartons to "1"
    And I set "Yellow" cartons to "3"
    And I update the estimate
    And I continue
    And I reach the review with the example details
    And I accept the terms "cpd-gtc-2020-08"
    And I place the order
    Then I see "Order reactivated"
    And the stored standard order quantity of "Amber" is "1"
    And the stored standard order quantity of "Yellow" is "3"
    When I follow "Go to your dashboard"
    Then I see "Yellow"

  Scenario: A subscription on hold is reactivated through the same path
    Given I have an active subscription
    And the subscription status is "OnHold"
    When I open the dashboard
    And I follow "Reactivate"
    Then the product type "HEETS" is checked
    When I continue
    And I continue
    And I continue
    And I reach the review with the example details
    And I accept the terms "cpd-gtc-2020-08"
    And I place the order
    Then I see "Order reactivated"
    And the stored status is "Active"
    And the stored orders are "Cancelled, Scheduled"
    And the cancelled order reason is "reactivate"
    And the outbox count of "reactivated" is "1"
    And the capture count is "0"

  Scenario Outline: Reactivate is not offered to an Active or Paused subscription
    Given I have an active subscription
    And the subscription status is "<status>"
    When I open the dashboard
    Then I do not see "Reactivate"
    When I open the reactivate page
    Then I do not see "Place order"
    And I do not see "HEETS"
    And the stored status is "<status>"
    And the outbox does not include "reactivated"

    Examples:
      | status |
      | Active |
      | Paused |

  Scenario: A customer without a subscription cannot reactivate
    When I open the reactivate page
    Then I see "You do not have a subscription yet."
    And I do not see "Place order"
