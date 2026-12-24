# CPD-10 — Pause and resume
# Behavior source: features/subscriptions-vertical-slices.md (CPD-10). Mechanisms p.9. No wireframe exists.
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z: monthly, Amber x2, first window
# 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00 (Europe/London). Every 2 weeks: 1 Jan, 15 Jan, 29 Jan ...
# Flow: dashboard link "My Details" -> /details link "Pause subscription" -> /pause (button "Confirm pause")
#   -> /pause/confirmation. The dashboard of a Paused subscription shows "Paused" and the button
#   "Resume subscription" (one form post, no terms, no checkout, no capture), then stays on /dashboard.
# Pause cancels a Scheduled open order (reason pause). A Processing or Dispatched order continues to delivery.
# While Paused no order is created, even after a delivery. Resume creates the next standard window whose cut-off
# is still in the future (cut-off at or before now does not count). The standard recurrence is the standard
# window start plus the cadence: monthly same day next month, every 2 weeks +14 days. The 90 day gap does not
# apply across a pause. With an order still in process, Resume creates nothing; that order's delivery does.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Pause and resume
  A customer stops deliveries without cancelling and later starts them again.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: Pause is offered on My Details and asks for confirmation
    Given I have an active subscription
    When I open the dashboard
    And I follow "My Details"
    Then I see "Pause subscription"
    When I follow "Pause subscription"
    Then I see "Your next delivery will be cancelled and no new delivery will be scheduled until you resume."
    And the stored status is "Active"
    And the outbox does not include "paused"

  Scenario: Pausing cancels a Scheduled order and leaves no future order
    Given I have an active subscription
    When I open the pause page
    And I confirm the pause
    Then I see "Your subscription is paused."
    And the stored status is "Paused"
    And the stored orders are "Cancelled"
    And the cancelled order reason is "pause"
    And the open order status is "none"
    And the outbox includes "paused"
    And the capture count is "0"
    When I follow "Go to your dashboard"
    Then I see "Paused"
    And I see "Resume subscription"
    And I see "No delivery is scheduled while your subscription is paused."
    And I do not see "Edit order"
    And I do not see "Edit frequency and dates"
    And I do not see "Reschedule"

  Scenario: Pausing a Processing order does not cancel or refund it and nothing follows it
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then I see "Order status: Processing"
    And the capture count is "1"
    When I open the pause page
    And I confirm the pause
    Then the stored status is "Paused"
    And the stored orders are "Processing"
    And the open order status is "Processing"
    And the capture count is "1"
    When I follow "Go to your dashboard"
    Then I see "Order status: Processing"
    And I see "Resume subscription"
    When the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then the stored orders are "Delivered"
    And the open order status is "none"
    And I see "No delivery is scheduled while your subscription is paused."

  Scenario: Nothing is created while Paused however far the clock moves
    Given I have an active subscription
    When I open the pause page
    And I confirm the pause
    And the clock is "2021-02-01T00:00:00.000Z"
    And I open the dashboard
    And the clock is "2021-06-15T00:00:00.000Z"
    And I open the dashboard
    Then the stored orders are "Cancelled"
    And the open order status is "none"
    And the capture count is "0"
    And the shipment event count is "0"
    And the stored status is "Paused"

  Scenario: Resume creates the next standard window without capture, terms or checkout
    Given I have an active subscription
    When I open the pause page
    And I confirm the pause
    And the clock is "2021-03-10T00:00:00.000Z"
    And I open the dashboard
    And I resume the subscription
    Then the stored status is "Active"
    And I see "Order status: Scheduled"
    And I see "1 Apr 2021 through 4 Apr 2021"
    And I see "25 Mar 2021 at 00:00"
    And I do not see "Resume subscription"
    And I do not see "terms"
    And the stored orders are "Cancelled, Scheduled"
    And the outbox includes "resumed"
    And the capture count is "0"

  Scenario Outline: Resume skips a window whose cut-off is not in the future
    Given I have an active subscription
    When I open the pause page
    And I confirm the pause
    And the clock is "<clock>"
    And I open the dashboard
    And I resume the subscription
    Then I see "<window>"

    Examples:
      | clock                    | window                   |
      | 2021-03-24T23:59:00.000Z | 1 Apr 2021 through 4 Apr 2021 |
      | 2021-03-25T00:00:00.000Z | 1 May 2021 through 4 May 2021 |

  Scenario: A bi-weekly subscription resumes on its own fortnight rhythm
    Given I have an active subscription every 2 weeks
    When I open the pause page
    And I confirm the pause
    And the clock is "2021-01-20T00:00:00.000Z"
    And I open the dashboard
    And I resume the subscription
    Then I see "29 Jan 2021 through 1 Feb 2021"
    And I see "Every 2 weeks"
    And I see "Order status: Scheduled"

  Scenario: Resume while an order is still in process creates nothing until it is delivered
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And I open the pause page
    And I confirm the pause
    And I follow "Go to your dashboard"
    And I resume the subscription
    Then the stored status is "Active"
    And the stored orders are "Processing"
    And the outbox includes "resumed"
    When the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then I see "Order status: Scheduled"
    And I see "1 Feb 2021 through 4 Feb 2021"

  Scenario: A resumed order can still be rescheduled and skipped after a long pause
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then I see "1 Feb 2021 through 4 Feb 2021"
    When I open the pause page
    And I confirm the pause
    And the clock is "2021-06-10T00:00:00.000Z"
    And I open the dashboard
    And I resume the subscription
    Then I see "1 Jul 2021 through 4 Jul 2021"
    And the stored orders are "Delivered, Cancelled, Scheduled"
    When I open the reschedule page
    And I enter the new start date "2021-07-08"
    And I save the new date
    Then I see "Your next delivery has been successfully rescheduled. Please see your revised dates below."
    And I see "8 Jul 2021 through 11 Jul 2021"

  Scenario: Resume is not offered to an Active subscription
    Given I have an active subscription
    When I open the dashboard
    Then I do not see "Resume subscription"

  Scenario Outline: Pause is not offered when the subscription is Inactive or OnHold
    Given I have an active subscription
    And the subscription status is "<status>"
    When I open the dashboard
    And I follow "My Details"
    Then I do not see "Pause subscription"
    When I open the pause page
    Then I do not see "Confirm pause"
    And the stored status is "<status>"
    And the outbox does not include "paused"

    Examples:
      | status   |
      | Inactive |
      | OnHold   |

  Scenario: A Paused subscription does not offer Pause again
    Given I have an active subscription
    When I open the pause page
    And I confirm the pause
    And I open the dashboard
    And I follow "My Details"
    Then I do not see "Pause subscription"

  Scenario: A customer without a subscription cannot pause
    When I open the pause page
    Then I see "You do not have a subscription yet."
    And I do not see "Confirm pause"
