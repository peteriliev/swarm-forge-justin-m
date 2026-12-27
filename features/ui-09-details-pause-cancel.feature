# UI-09 — My Details, pause, cancel, and reactivate
# Behavior source: features/subscriptions-vertical-slices.md (UI-09). Wireframes docs/wireframes/p-23.png, p-24.png, p-28.png.
# After the simulator reset, the clock is 2020-12-01T00:00:00.000Z. The active subscription ships to
# "1 Example Street", London, SW1A 1AA, phone 07700900123, paid by Visa ending 4242, expires 12/2028.
# My Details shows headed sections Delivery, Payment method, and Billing address, each with its existing change link.
# Pause sits under the payment block. Cancel subscription is an outlined button at the end.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: My Details, pause, cancel, and reactivate
  A subscriber sees their details laid out clearly, and pause and cancel are
  easy to find.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: My Details shows headed sections in wireframe order
    Given I have an active subscription
    When I open the dashboard
    And I follow "My Details"
    Then the tab "My Details" is current
    And the details sections are in this order:
      | section          |
      | Delivery         |
      | Payment method   |
      | Billing address  |
    And I see "1 Example Street"
    And I see "07700900123"
    And I see "Visa ending 4242, expires 12/2028"

  Scenario: Pause comes before cancel at the end of My Details
    Given I have an active subscription
    When I open the dashboard
    And I follow "My Details"
    Then "Pause subscription" comes before "Cancel subscription"
    And there is exactly one link "Change"
    And there is exactly one link "Change payment method"
    And there is exactly one link "Change billing address"

  Scenario: The cancel confirmation keeps its controls
    Given I have an active subscription
    When I open the cancel page
    Then I see "Are you sure you'd like to cancel?"
    And I see the button "Yes, please cancel"
    And I see the link "No, keep my Premium Delivery"

  Scenario: The cancelled page offers My account and Reactivate
    Given I have an active subscription
    When I open the cancel page
    And I confirm the cancellation
    Then I see "Your Premium Delivery has been cancelled"
    And I see the link "My account"
    And I see the link "Cancelled in error? Reactivate"

  Scenario: Reactivating ends on the reactivated confirmation
    Given I have an active subscription
    When I open the cancel page
    And I confirm the cancellation
    And I follow "Cancelled in error? Reactivate"
    And I continue
    And I continue
    And I continue
    And I reach the review with the example details
    And I accept the terms "cpd-gtc-2020-08"
    And I place the order
    Then I see "Order reactivated"
    And I see "Your subscription has been reactivated."

  @visual
  Scenario: My Details matches its baseline at desktop width
    Given I have an active subscription
    When I open the details page
    Then the page matches baseline "details" at "desktop"

  @visual
  Scenario: My Details matches its baseline at mobile width
    Given I have an active subscription
    When I open the details page
    Then the page matches baseline "details" at "mobile"
