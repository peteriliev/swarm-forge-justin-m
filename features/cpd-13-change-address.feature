# CPD-13 — Change the delivery address
# Behavior source: features/subscriptions-vertical-slices.md (CPD-13). Copy from PDF p.15, p.19, p.28.
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z: monthly, Amber x2, first window
# 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00 (Europe/London).
# The fixture ship-to is "1 Example Street, London", phone "07700900123".
# Flow: dashboard link "My Details" -> /details (link "Change") -> /details/change (fields "Address line 1",
#   "Address line 2 (optional)", "City", "Postcode", "Country" prefilled "United Kingdom", "Phone";
#   buttons "Find address" and "Save details") -> /details/confirmation.
# The observe seam shows "line1, city" only. The postcode is never on the observe page; it is checked on the visible pages.
# One ship-to lives on the customer profile. Before the cut-off the open order's ship-to is updated too.
# A Processing or Dispatched order keeps the ship-to copied onto it. The next scheduled order uses the new address.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Change the delivery address
  A customer changes where the delivery goes. The address must be in the United Kingdom.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: My Details shows the current address and phone with a Change link
    Given I have an active subscription
    When I open the dashboard
    And I follow "My Details"
    Then I see "1 Example Street"
    And I see "SW1A 1AA"
    And I see "07700900123"
    When I follow "Change"
    Then the field "Address line 1" is "1 Example Street"
    And the field "Country" is "United Kingdom"
    And the field "Phone" is "07700900123"

  Scenario: Looking up N5 3TW fills the address from the directory
    Given I have an active subscription
    When I open the change details page
    And I enter postcode "N5 3TW"
    And I look up the postcode
    Then the field "Address line 1" is "16 Ravensdale Road"
    And the field "City" is "London"
    And the field "Postcode" is "N5 3TW"

  Scenario: An unknown postcode asks for the address by hand and keeps typed fields
    Given I have an active subscription
    When I open the change details page
    And I enter address line 1 "9 Typed Lane"
    And I enter postcode "ZZ9 9ZZ"
    And I look up the postcode
    Then I see "We could not find that postcode. Enter the address by hand."
    And the field "Address line 1" is "9 Typed Lane"
    And the field "Postcode" is "ZZ9 9ZZ"

  Scenario: A change before the cut-off updates the profile and the open order
    Given I have an active subscription
    When I open the change details page
    And I enter address line 1 "22 New Road"
    And I enter city "Leeds"
    And I enter postcode "LS1 4AP"
    And I enter phone "07700900999"
    And I save my details
    Then I see "You have successfully changed your address or contact details."
    And I see "22 New Road"
    And I see "LS1 4AP"
    And I see "07700900999"
    And the profile ship-to is "22 New Road, Leeds"
    And the open order ship-to is "22 New Road, Leeds"
    And the outbox includes "address_changed"
    And the capture count is "0"
    When I follow "Go to your dashboard"
    Then I see "Order status: Scheduled"

  Scenario: A change after the cut-off keeps the processing order and moves the next one
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then I see "Order status: Processing"
    When I open the change details page
    And I enter address line 1 "22 New Road"
    And I enter city "Leeds"
    And I enter postcode "LS1 4AP"
    And I save my details
    Then I see "You have successfully changed your address or contact details."
    And the profile ship-to is "22 New Road, Leeds"
    And the open order ship-to is "1 Example Street, London"
    And the outbox includes "address_changed"
    When I follow "Go to your dashboard"
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I open the dashboard
    Then I see "Order status: Scheduled"
    And the open order ship-to is "22 New Road, Leeds"

  Scenario Outline: An incomplete or foreign address is rejected and nothing is saved
    Given I have an active subscription
    When I open the change details page
    And I enter address line 1 "<line1>"
    And I enter postcode "<postcode>"
    And I enter country "<country>"
    And I save my details
    Then I see "<error>"
    And the profile ship-to is "1 Example Street, London"
    And the open order ship-to is "1 Example Street, London"
    And the outbox does not include "address_changed"

    Examples:
      | line1            | postcode | country        | error                                        |
      | 22 New Road      |          | United Kingdom | Enter your postcode.                         |
      |                  | LS1 4AP  | United Kingdom | Enter the first line of your address.        |
      | 22 New Road      | LS1 4AP  | France         | We deliver to the United Kingdom only.       |

  Scenario: A customer without a subscription has no details to change
    When I open the change details page
    Then I see "You do not have a subscription yet."
    And I do not see "Save details"
