# UI-08 — Steer the next delivery
# Behavior source: features/subscriptions-vertical-slices.md (UI-08). Wireframes docs/wireframes/p-20.png, p-21.png,
# p-22.png, p-36.png, p-37.png.
# After the simulator reset, the clock is 2020-12-01T00:00:00.000Z. The active subscription is monthly Amber x2,
# window 1 Jan 2021 through 4 Jan 2021.
# Confirmation pages keep their URLs. Each shows its existing sentence inside a success notice (green ✓).
# Near-limit skip warnings are action notices (amber !). The dismiss button renders only after hydration.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Steer the next delivery
  A subscriber changes the next delivery with the configurator look and
  sees a clear confirmation.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: Reschedule or skip offers two cards
    Given I have an active subscription
    When I open the dashboard
    And I follow "Reschedule or skip"
    Then I see "New start date"
    And I see "Skip this delivery"

  Scenario: Skip lengths are cards that show the resume date
    Given I have an active subscription
    When I open the skip page
    Then I see "1 month, resume 1 Feb 2021"
    And I see "2 months, resume 1 Mar 2021"

  Scenario: A confirmed skip shows a success notice above the revised dates
    Given I have an active subscription
    When I open the skip page
    And I choose the skip length "1 month"
    And I confirm the skip
    Then a success notice says "Your request to skip a delivery was successful. Please see below for the revised dates for your next delivery."
    And I see "1 Feb 2021 through 4 Feb 2021"

  Scenario: A confirmed reschedule shows a success notice
    Given I have an active subscription
    When I open the reschedule page
    And I enter the new start date "2021-01-08"
    And I save the new date
    Then a success notice says "Your next delivery has been successfully rescheduled. Please see your revised dates below."

  Scenario: A saved edit shows a success notice
    Given I have an active subscription
    When I open the dashboard
    And I follow "Edit order"
    And I continue
    And I set "Amber" cartons to "3"
    And I save the order changes
    Then a success notice says "You have successfully changed your next and all future orders. Please see below for details."

  Scenario: A frequency change shows a success notice
    Given I have an active subscription
    When I open the change page
    And I choose the frequency "Every 2 weeks"
    And I continue
    And I accept the terms "cpd-gtc-2020-08"
    And I save the schedule
    Then a success notice says "You have successfully changed the frequency of your regular delivery."

  Scenario: The skip near-limit warning is an action notice
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I open the skip page
    And I choose the skip length "1 month"
    And I confirm the skip
    And I open the skip page
    Then an action notice says "You have already skipped delivery. Please note that you are only able to skip a maximum of 90 consecutive days."

  @js
  Scenario: Dismissing a success notice hides it and keeps the revised dates
    Given I have an active subscription
    When I open the skip page
    And I choose the skip length "1 month"
    And I confirm the skip
    And the page has finished hydrating
    And I dismiss the notice
    Then I do not see "Your request to skip a delivery was successful."
    And I see "1 Feb 2021 through 4 Feb 2021"
    And the browser console has no errors
