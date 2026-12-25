# CPD-18 — Failed delivery, refund, and recovery
# Behavior source: features/subscriptions-vertical-slices.md (CPD-18). PDF p.32, p.38.
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z: monthly, Amber x2, first window
# 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00 (Europe/London). A Dispatched order is reached by
# moving the clock to 2020-12-25T00:01:00.000Z (capture of 9900 pence), opening the dashboard, and sending the
# delivery event "dispatch". The failure event is sent through the same seam as the delivery events:
# the delivery event "failed".
# A failure on a Dispatched order: the order becomes Undelivered, the captured amount (tax included) is refunded
# once through the capture port, the subscription is OnHold, and the outbox gets delivery_failed. No next order is
# created. Only CPD-16 reactivation brings the subscription back to Active. A failure on an order that is not
# Dispatched is refused. A failure on a subscription whose cancellation is pending ends it as Inactive instead.
# A hold ends after 90 days (CPD-19), so the long-clock scenario stops at day 80, 2021-03-15.
# The observe seam adds "Refund calls" and "Last refunded amount".
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Failed delivery, refund, and recovery
  A shipment that did not arrive is refunded and the subscription waits for the customer to correct it.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: A failed delivery is refunded in full and puts the subscription on hold
    Given I have a dispatched order
    When the delivery event "failed" is sent
    And I reload the dashboard
    Then I see "Order status: Undelivered"
    And I see "Amount refunded: £99.00"
    And I see "Your delivery was unsuccessful. It has been cancelled and refunded. To resume service, please review and update your delivery information below."
    And I see "My Details"
    And I see "Reactivate"
    And the stored status is "OnHold"
    And the stored orders are "Undelivered"
    And the open order status is "none"
    And the refund count is "1"
    And the last refunded amount is "9900"
    And the capture count is "1"
    And the outbox count of "delivery_failed" is "1"

  Scenario: The refund happens once and the order is never delivered afterwards
    Given I have a dispatched order
    When the delivery event "failed" is sent
    Then the delivery event "failed" is refused
    And the delivery event "delivered" is refused
    And the delivery event "dispatch" is refused
    And the refund count is "1"
    And the stored orders are "Undelivered"
    And the outbox count of "delivery_failed" is "1"

  Scenario: A failure is refused unless the order is Dispatched
    Given I have an active subscription
    Then the delivery event "failed" is refused
    When the clock is "2020-12-25T00:01:00.000Z"
    And I open the dashboard
    Then the delivery event "failed" is refused
    When the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    Then the delivery event "failed" is refused
    And the refund count is "0"
    And the stored status is "Active"
    And the stored orders are "Delivered, Scheduled"
    And the outbox does not include "delivery_failed"

  Scenario: Nothing is scheduled while on hold and only reactivation leads back to Active
    Given I have a dispatched order
    When the delivery event "failed" is sent
    And the clock is "2021-03-15T00:00:00.000Z"
    And I open the dashboard
    Then the stored orders are "Undelivered"
    And the stored status is "OnHold"
    And the capture count is "1"
    And I do not see "Resume subscription"
    And I do not see "Edit order"
    And I do not see "Edit frequency and dates"
    And I do not see "Cancel subscription"
    When I open the edit page
    Then I do not see "Save changes"
    And the stored status is "OnHold"

  Scenario: The customer corrects the address and reactivates
    Given I have a dispatched order
    When the delivery event "failed" is sent
    And I open the change details page
    And I enter address line 1 "22 New Road"
    And I enter city "Leeds"
    And I enter postcode "LS1 4AP"
    And I save my details
    Then the stored status is "OnHold"
    When I open the dashboard
    And I follow "Reactivate"
    And I continue
    And I continue
    And I continue
    And I reach the review with the example details
    And I accept the terms "cpd-gtc-2020-08"
    And I place the order
    Then I see "Order reactivated"
    And the stored status is "Active"
    And the stored orders are "Undelivered, Scheduled"
    And the refund count is "1"
    And the capture count is "1"
    And the outbox count of "reactivated" is "1"

  Scenario: A failed delivery ends a pending cancellation as Inactive
    Given I have a dispatched order
    When I open the cancel page
    And I confirm the cancellation
    Then the stored status is "Active"
    And the cancellation pending flag is "true"
    When the delivery event "failed" is sent
    Then the stored status is "Inactive"
    And the cancellation pending flag is "false"
    And the stored orders are "Undelivered"
    And the refund count is "1"
    And the outbox count of "cancelled" is "1"
    And the outbox count of "delivery_failed" is "1"
