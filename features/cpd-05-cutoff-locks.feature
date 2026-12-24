# CPD-05 — Cut-off locks the open order
# Behavior source: features/subscriptions-vertical-slices.md (CPD-05).
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z.
# Window 1-4 Jan 2021 locks at 25 Dec 2020 00:00 Europe/London (= 2020-12-25T00:00:00.000Z in winter).
# At or after the cut-off instant the open order is Processing. Nothing ships.
# CPD-06 supersedes the CPD-05 no-capture line: processing captures once and the dashboard shows the charged amount.
# The lock is evaluated from the injected clock when a page is read. Do not re-implement it per page.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Cut-off locks the open order
  The dashboard says until when the next delivery can be edited. When the clock
  passes the cut-off, the open order is locked as Processing.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: Before the cut-off the order is Scheduled and editable
    Given I have an active subscription
    And the clock is "2020-12-24T23:59:00.000Z"
    When I open the dashboard
    Then I see "Order status: Scheduled"
    And I see "You can edit this order until 25 Dec 2020 at 00:00."
    And I do not see "will not change"
    And the open order status is "Scheduled"

  Scenario: One minute after the cut-off the order is Processing
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then I see "Order status: Processing"
    And I see "This order is being processed and will not change."
    And I see "Changes you make now apply to your following delivery."
    And I do not see "You can edit this order until"
    And the open order status is "Processing"
    And I see "Standard price"
    And I see "£100.00"
    And I see "£99.00"
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I see "2 cartons"

  Scenario: At the cut-off instant the order locks
    Given I have an active subscription
    And the clock is "2020-12-25T00:00:00.000Z"
    When I open the dashboard
    Then the open order status is "Processing"

  Scenario: A locked order does not ship, and the standard order stays
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then the capture count is "1"
    And the shipment event count is "0"
    And the stored status is "Active"
    And the stored subscription count is "1"
    And the stored standard order quantity of "Amber" is "2"
    And the locked order address is a copy of the delivery details

  Scenario: The lock is the same after a reload
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And I reload the dashboard
    Then I see "Order status: Processing"
    And the open order status is "Processing"

  Scenario Outline: A bi-weekly order locks at the same cut-off
    Given I have an active subscription every 2 weeks
    And the clock is "<instant>"
    When I open the dashboard
    Then I see "Every 2 weeks"
    And I see "Order status: <status>"
    And the open order status is "<status>"

    Examples:
      | instant                  | status     |
      | 2020-12-24T23:59:00.000Z | Scheduled  |
      | 2020-12-25T00:01:00.000Z | Processing |
