# CPD-15 — Cancel without a fee
# Behavior source: features/subscriptions-vertical-slices.md (CPD-15). PDF p.9 and p.23.
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z: monthly, Amber x2, first window
# 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00 (Europe/London).
# Flow: dashboard link "My Details" -> /details link "Cancel subscription" -> /cancel ("Are you sure you'd like to cancel?",
#   button "Yes, please cancel", link "No, keep my Premium Delivery") -> /cancel/confirmation
#   ("Your Premium Delivery has been cancelled", links "My account" and "Cancelled in error? Reactivate").
# A Scheduled open order becomes Cancelled (reason cancel) and the subscription is Inactive at once.
# A Processing or Dispatched order continues: the subscription stays Active with the cancellation pending and
# turns Inactive when that order is Delivered. No further order is created. Cancel never calls capture.
# Cancel is offered to an Active or Paused subscription. While the cancellation is pending, Edit, Change, Pause and
# Cancel are not offered. The Reactivate link goes to /reactivate, which CPD-16 builds.
# The Premium Delivery wording is the PDF's own copy for this screen.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Cancel without a fee
  A customer cancels at any time. Nothing is charged and nothing already captured is refunded.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: Cancel is offered on My Details and the customer can keep the subscription
    Given I have an active subscription
    When I open the dashboard
    And I follow "My Details"
    Then I see "Cancel subscription"
    When I follow "Cancel subscription"
    Then I see "Are you sure you'd like to cancel?"
    And I see "Yes, please cancel"
    And I see "No, keep my Premium Delivery"
    When I follow "No, keep my Premium Delivery"
    Then the stored status is "Active"
    And the stored orders are "Scheduled"
    And the outbox does not include "cancelled"

  Scenario: Cancelling a Scheduled order makes the subscription Inactive at once
    Given I have an active subscription
    When I open the cancel page
    And I confirm the cancellation
    Then I see "Your Premium Delivery has been cancelled"
    And I see "My account"
    And I see "Cancelled in error? Reactivate"
    And the stored status is "Inactive"
    And the stored orders are "Cancelled"
    And the cancelled order reason is "cancel"
    And the open order status is "none"
    And the cancellation pending flag is "false"
    And the outbox count of "cancelled" is "1"
    And the capture count is "0"
    When I follow "My account"
    Then I see "Inactive"
    And I see "Your Premium Delivery has been cancelled"
    And I see "Cancelled in error? Reactivate"
    And I do not see "Order status"

  Scenario: A cancelled order never proceeds to processing
    Given I have an active subscription
    When I open the cancel page
    And I confirm the cancellation
    And the clock is "2020-12-25T00:01:00.000Z"
    And I open the dashboard
    And the clock is "2021-06-15T00:00:00.000Z"
    And I open the dashboard
    Then the stored orders are "Cancelled"
    And the stored status is "Inactive"
    And the capture count is "0"
    And the shipment event count is "0"

  Scenario: Cancelling a Processing order lets it finish and then the subscription is Inactive
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then I see "Order status: Processing"
    And the capture count is "1"
    When I open the cancel page
    And I confirm the cancellation
    Then I see "Your Premium Delivery has been cancelled"
    And I see "Your current order will still be delivered."
    And the stored status is "Active"
    And the cancellation pending flag is "true"
    And the stored orders are "Processing"
    And the outbox count of "cancelled" is "1"
    And the capture count is "1"
    When I follow "My account"
    Then I see "Cancellation pending: your subscription ends after this delivery."
    And I see "Order status: Processing"
    When the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then the stored status is "Inactive"
    And the stored orders are "Delivered"
    And the open order status is "none"
    And the cancellation pending flag is "false"
    And the outbox count of "cancelled" is "1"
    And the capture count is "1"
    And I see "Inactive"
    And I do not see "Cancellation pending"

  Scenario: While a cancellation is pending the change controls are not offered
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And I open the cancel page
    And I confirm the cancellation
    And I follow "My account"
    Then I do not see "Edit order"
    And I do not see "Edit frequency and dates"
    When I follow "My Details"
    Then I do not see "Pause subscription"
    And I do not see "Cancel subscription"
    When I open the cancel page
    Then I do not see "Yes, please cancel"

  Scenario: A Paused subscription with no open order can be cancelled
    Given I have an active subscription
    When I open the pause page
    And I confirm the pause
    And I open the cancel page
    And I confirm the cancellation
    Then I see "Your Premium Delivery has been cancelled"
    And the stored status is "Inactive"
    And the stored orders are "Cancelled"
    And the cancelled order reason is "pause"
    And the outbox count of "cancelled" is "1"
    And the capture count is "0"

  Scenario Outline: Cancel is not offered when the subscription is Inactive or OnHold
    Given I have an active subscription
    And the subscription status is "<status>"
    When I open the dashboard
    And I follow "My Details"
    Then I do not see "Cancel subscription"
    When I open the cancel page
    Then I do not see "Yes, please cancel"
    And the stored status is "<status>"
    And the outbox does not include "cancelled"

    Examples:
      | status   |
      | Inactive |
      | OnHold   |

  Scenario: A customer without a subscription cannot cancel
    When I open the cancel page
    Then I see "You do not have a subscription yet."
    And I do not see "Yes, please cancel"
