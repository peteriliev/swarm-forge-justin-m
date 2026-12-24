# CPD-11 — Change flavours and quantities
# Behavior source: features/subscriptions-vertical-slices.md (CPD-11). Copy from PDF p.21 and p.36.
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z: monthly, Amber x2, first window
# 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00 (Europe/London).
# Edit flow: dashboard link "Edit order" -> /edit/type (prefilled, button "Continue") ->
# /edit/items (prefilled; buttons "Update estimate" and "Save changes") -> /edit/confirmation.
# Frequency and dates are not on these pages. Saving takes no payment.
# Before cut-off the Scheduled order changes with the standard order. After cut-off only the standard order changes.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Change flavours and quantities
  A customer changes the flavours and carton counts of the standing order. The CPD-03
  rules still apply. Frequency and dates stay as they are.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: The edit flow opens prefilled and has no frequency or date step
    Given I have an active subscription
    When I open the dashboard
    And I follow "Edit order"
    Then the product type "HEETS" is checked
    And the product type "VEEV" is not checked
    And I do not see "Once a month"
    When I continue
    Then the cartons for "Amber" are "2"
    And I see "2 / 5 cartons max"
    And I do not see "1 Jan 2021 through 4 Jan 2021"
    And I do not see "Once a month"

  Scenario: An edit before the cut-off changes the standard order and the scheduled order
    Given I have an active subscription
    When I open the edit page
    And I select the product type "VEEV"
    And I continue
    And I set "Yellow" cartons to "1"
    And I set "Classic Auburn" cartons to "2"
    And I update the estimate
    Then I see "5 / 5 cartons max"
    And I see "£182.50"
    When I save the order changes
    Then I see "You have successfully changed your next and all future orders. Please see below for details."
    And I see "Amber"
    And I see "Yellow"
    And I see "Classic Auburn"
    And I see "IQOS cleaning sticks"
    And I see "£182.50"
    And the outbox includes "order_changed"
    And the stored standard order quantity of "Classic Auburn" is "2"
    And the stored standard order quantity of "Yellow" is "1"
    And the capture count is "0"
    When I follow "Go to your dashboard"
    Then I see "Classic Auburn"
    And I see "£182.50"
    And I see "Once a month"
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I see "25 Dec 2020 at 00:00"
    And I see "Order status: Scheduled"
    And the stored orders are "Scheduled"

  Scenario Outline: The configurator rules apply to an edit and nothing is saved when it fails
    Given I have an active subscription
    When I open the edit page
    And I continue
    And I set "Amber" cartons to "<cartons>"
    And I save the order changes
    Then I see "A minimum of 2 cartons and a maximum of 5 cartons apply to the whole order."
    And I am still on the edit "items" step
    And the outbox does not include "order_changed"
    And the stored standard order quantity of "Amber" is "2"

    Examples:
      | cartons |
      | 1       |
      | 6       |

  Scenario: At least one product type is required
    Given I have an active subscription
    When I open the edit page
    And I deselect the product type "HEETS"
    And I continue
    Then I see "Select at least one product type."
    And I am still on the edit "type" step

  Scenario: A selected type needs at least one carton
    Given I have an active subscription
    When I open the edit page
    And I select the product type "VEEV"
    And I continue
    And I save the order changes
    Then I see "Choose at least one carton for each product type you select."
    And I am still on the edit "items" step
    And the stored standard order quantity of "Classic Auburn" is "0"

  Scenario: An out-of-stock flavour cannot be added
    Given I have an active subscription
    And the stock of "Yellow" is "0"
    When I open the edit page
    And I continue
    Then I see "Out of stock"
    And "Yellow" is not selectable
    And "Turquoise" is selectable

  Scenario: A bi-weekly edit must stay at exactly 2 cartons and keeps its frequency
    Given I have an active subscription every 2 weeks
    When I open the edit page
    And I continue
    And I set "Amber" cartons to "3"
    And I save the order changes
    Then I see "Every 2 weeks orders must be exactly 2 cartons."
    And I am still on the edit "items" step
    When I set "Amber" cartons to "0"
    And I set "Yellow" cartons to "2"
    And I save the order changes
    Then I see "You have successfully changed your next and all future orders."
    And the stored standard order quantity of "Yellow" is "2"
    When I follow "Go to your dashboard"
    Then I see "Every 2 weeks"
    And I see "Yellow"
    And I see "1 Jan 2021 through 4 Jan 2021"

  Scenario: An edit after the cut-off leaves the processing order and changes the next cycle
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then I see "Order status: Processing"
    And I see "Amount charged: £99.00"
    When I follow "Edit order"
    And I select the product type "VEEV"
    And I continue
    And I set "Classic Auburn" cartons to "2"
    And I save the order changes
    Then I see "You have successfully changed your next and all future orders. Please see below for details."
    And the outbox includes "order_changed"
    And the stored standard order quantity of "Classic Auburn" is "2"
    When I follow "Go to your dashboard"
    Then I see "Order status: Processing"
    And I see "Amount charged: £99.00"
    And I do not see "Classic Auburn"
    And the capture count is "1"
    When the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then I see "Order status: Scheduled"
    And I see "1 Feb 2021 through 4 Feb 2021"
    And I see "Classic Auburn"
    And I see "Estimated total"
    And I see "£135.00"
    And the delivered order keeps the price snapshot total "9900"

  Scenario: A customer without a subscription cannot edit
    When I open the edit page
    Then I see "You do not have a subscription yet."
    And I do not see "Save changes"
