# CPD-17 — Hold when a chosen flavour is out of stock
# Behavior source: features/subscriptions-vertical-slices.md (CPD-17). PDF p.32, p.37, p.38.
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z: monthly, Amber x2, first window
# 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00 (Europe/London).
# "I have an active subscription with Amber and Yellow" subscribes with Amber x2 and then edits the order (CPD-11)
# to Amber x2 + Yellow x1, so the open order and the standard order both hold Yellow.
# The shop checks stock every time it projects the clock (a page view, a clock move, or a stock change through the
# stock seam). A Scheduled order of an Active subscription with a paid line at stock 0 is held: the subscription
# is OnHold, the order stays Scheduled and uncaptured, out_of_stock is appended once for that order, and the
# dashboard names each out-of-stock flavour. The hold is sticky: restocking does not release it. The customer
# releases it by replacing the line in the order editor (CPD-11), which returns the subscription to Active.
# If the customer does nothing, the held order is cancelled (reason out_of_stock) at its cut-off, never captured,
# and the next standard window gets a new Scheduled order from the standard lines. That order is held again when a
# line is still at stock 0, otherwise the subscription is Active. An order already Processing is never held.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Hold when a chosen flavour is out of stock
  A customer is told before the cut-off that a flavour on the next delivery is out of stock.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: A flavour at stock 0 on the order holds the subscription and names the flavour
    Given I have an active subscription with Amber and Yellow
    And the stock of "Yellow" is "0"
    When I open the dashboard
    Then I see "Yellow HEETs are currently out of stock and your order can’t be delivered. You can keep the same items for your next delivery, or choose another flavour."
    And I see "OnHold"
    And I see "Edit order"
    And the stored status is "OnHold"
    And the stored orders are "Scheduled"
    And the capture count is "0"
    And the outbox count of "out_of_stock" is "1"
    When I reload the dashboard
    And I reload the dashboard
    Then the outbox count of "out_of_stock" is "1"

  Scenario: Replacing the flavour before the cut-off returns the subscription to Active
    Given I have an active subscription with Amber and Yellow
    And the stock of "Yellow" is "0"
    When I open the dashboard
    And I follow "Edit order"
    And I continue
    Then I see "Out of stock"
    And "Yellow" is not selectable
    When I set "Turquoise" cartons to "1"
    And I save the order changes
    Then I see "You have successfully changed your next and all future orders. Please see below for details."
    And the stored status is "Active"
    And the stored standard order quantity of "Turquoise" is "1"
    And the stored standard order quantity of "Yellow" is "0"
    And the outbox count of "out_of_stock" is "1"
    When I follow "Go to your dashboard"
    Then I see "Order status: Scheduled"
    And I see "Turquoise"
    And I do not see "out of stock and your order"
    When the clock is "2020-12-25T00:01:00.000Z"
    And I open the dashboard
    Then I see "Order status: Processing"
    And the capture count is "1"

  Scenario: Doing nothing skips this cycle and holds the next order again while the stock is still 0
    Given I have an active subscription with Amber and Yellow
    And the stock of "Yellow" is "0"
    When I open the dashboard
    And the clock is "2020-12-25T00:01:00.000Z"
    And I open the dashboard
    Then the stored orders are "Cancelled, Scheduled"
    And the cancelled order reason is "out_of_stock"
    And the stored status is "OnHold"
    And I see "1 Feb 2021 through 4 Feb 2021"
    And I see "Yellow HEETs are currently out of stock"
    And the capture count is "0"
    And the shipment event count is "0"
    And the outbox count of "out_of_stock" is "2"

  Scenario: Doing nothing and restocking in time lets the next cycle go ahead
    Given I have an active subscription with Amber and Yellow
    And the stock of "Yellow" is "0"
    When I open the dashboard
    And the stock of "Yellow" is "10"
    And the clock is "2020-12-25T00:01:00.000Z"
    And I open the dashboard
    Then the stored orders are "Cancelled, Scheduled"
    And the stored status is "Active"
    And I see "1 Feb 2021 through 4 Feb 2021"
    And I do not see "out of stock and your order"
    And the capture count is "0"
    And the outbox count of "out_of_stock" is "1"
    When the clock is "2021-01-25T00:01:00.000Z"
    And I open the dashboard
    Then I see "Order status: Processing"
    And the capture count is "1"

  Scenario: A flavour that is not on the order does not hold the subscription
    Given I have an active subscription
    And the stock of "Yellow" is "0"
    When the clock is "2020-12-25T00:01:00.000Z"
    And I open the dashboard
    Then the stored status is "Active"
    And I see "Order status: Processing"
    And the capture count is "1"
    And the outbox does not include "out_of_stock"

  Scenario: A Processing order is not held when its flavour runs out
    Given I have an active subscription with Amber and Yellow
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then I see "Order status: Processing"
    When the stock of "Yellow" is "0"
    And I reload the dashboard
    Then the stored status is "Active"
    And the stored orders are "Processing"
    And the outbox does not include "out_of_stock"

  Scenario: A hold from a declined payment does not open the flavour editor
    Given I have an active subscription
    And the payment is primed to "decline"
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then the stored status is "OnHold"
    And I do not see "Edit order"
    When I open the edit page
    Then I do not see "Save changes"
    And the stored status is "OnHold"
