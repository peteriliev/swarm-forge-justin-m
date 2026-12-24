# CPD-04 — Deliver every two weeks
# Behavior source: features/subscriptions-vertical-slices.md (CPD-04).
# After the simulator reset, the clock is 2020-12-01T00:00:00.000Z (00:00 Europe/London).
# The first window is 1 Jan 2021 through 4 Jan 2021. Following window: start + 14 days.
# Choosing "Every 2 weeks" resets the draft to exactly 2 cartons (Amber x2).
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Deliver every two weeks
  A fixture customer chooses a two-week cadence. It allows exactly 2 paid cartons.
  The monthly cadence from CPD-01 and CPD-03 keeps working.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: The frequency step offers both cadences with their carton ranges
    When I open the frequency step
    Then I see "Once a month"
    And I see "2–5 cartons"
    And I see "Every 2 weeks"
    And I see "2 cartons only"

  Scenario: Choosing every 2 weeks sets exactly 2 cartons
    When I open the items step with product types "HEETS"
    And I set "Amber" cartons to "5"
    And I update the estimate
    And I open the frequency step
    And I choose the frequency "Every 2 weeks"
    And I continue
    Then I see "2 / 2 cartons"
    And the draft quantity of "Amber" is "2"

  Scenario Outline: Every 2 weeks cannot be placed with other than 2 cartons
    When I open the items step with frequency "Every 2 weeks"
    And I set "Amber" cartons to "<cartons>"
    And I continue
    Then I see "Every 2 weeks orders must be exactly 2 cartons."
    And I am still on the "items" step

    Examples:
      | cartons |
      | 1       |
      | 3       |

  Scenario: Every 2 weeks with Amber x2 is estimated at £99.00
    When I open the items step with frequency "Every 2 weeks"
    And I update the estimate
    Then I see "Standard price"
    And I see "£100.00"
    And I see "−£5.00"
    And I see "£95.00"
    And I see "£4.00"
    And I see "Estimated total"
    And I see "£99.00"

  Scenario: The date step says deliveries repeat every two weeks
    When I open the items step with frequency "Every 2 weeks"
    And I continue
    Then the only start date offered is "1 Jan 2021"
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I see "Later deliveries repeat every 2 weeks from this window."
    And I do not see "Later deliveries use the same dates."
    And I see "Following window: 15 Jan 2021 through 18 Jan 2021"
    And I see "Following cut-off: 8 Jan 2021 at 00:00"

  Scenario: A bi-weekly subscription shows its cadence on review and dashboard
    When I open the items step with frequency "Every 2 weeks"
    And I continue
    And I continue
    And I enter full name "Anne-Marie O'Neil"
    And I enter phone "07700900123"
    And I enter address line 1 "1 Example Street"
    And I enter city "London"
    And I enter postcode "SW1A 1AA"
    And I continue
    And I enter card number "4242424242424242"
    And I enter expiry month "12"
    And I enter expiry year "2028"
    And I continue
    Then I am on the review page
    And I see "Every 2 weeks"
    And I do not see "Once a month"
    And I see "£99.00"
    When I accept the terms "cpd-gtc-2020-08"
    And I place the order
    Then I see "Order confirmed"
    And I see "£99.00"
    And the capture count is "0"
    When I follow "Go to your dashboard"
    Then I see "Every 2 weeks"
    And I do not see "Once a month"
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I see "25 Dec 2020 at 00:00"
    And I see "Following window: 15 Jan 2021 through 18 Jan 2021"
    And I see "Following cut-off: 8 Jan 2021 at 00:00"
    And I see "£99.00"

  Scenario: Going back to monthly allows up to 5 cartons again
    When I open the items step with frequency "Every 2 weeks"
    And I open the frequency step
    And I choose the frequency "Once a month"
    And I continue
    And I set "Amber" cartons to "5"
    And I continue
    Then the only start date offered is "1 Jan 2021"
    And I see "Later deliveries use the same dates."
    And I do not see "Following window"
