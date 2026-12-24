# CPD-12 — Change frequency and regular dates
# Behavior source: features/subscriptions-vertical-slices.md (CPD-12). Copy from PDF p.22, p.36, p.37, p.38.
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z: monthly, Amber x2, first window
# 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00 (Europe/London).
# Flow: dashboard link "Edit frequency and dates" -> /change/frequency (button "Continue") ->
#   /change/items (only when the quantity is illegal for the chosen frequency, or through the link
#   "Adjust quantities"; reuses the CPD-03 items page; buttons "Update estimate" and "Continue") ->
#   /change/date (field "Regular start date", ISO yyyy-mm-dd, terms checkbox, button "Save schedule") ->
#   /change/confirmation.
# The picked start becomes the standard window start. Before cut-off it is also the open order's start.
# After cut-off the open order is untouched and the picked start is the next order's start.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Change frequency and regular dates
  A customer changes how often and on which dates deliveries repeat. The terms must be
  accepted again, and the quantity must be legal for the chosen frequency.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: The change flow offers both frequencies and a prefilled date
    Given I have an active subscription
    When I open the dashboard
    And I follow "Edit frequency and dates"
    Then I see "Once a month"
    And I see "Every 2 weeks"
    When I continue
    Then the regular start date is "2021-01-01"
    And I see "Later deliveries use the same dates."

  Scenario: Changing the dates before the cut-off moves the open order and the standard order
    Given I have an active subscription
    When I open the change page
    And I continue
    And I enter the regular start date "2021-01-10"
    And I accept the terms "cpd-gtc-2020-08"
    And I save the schedule
    Then I see "You have successfully changed the dates of your regular delivery. Please see below for details."
    And I do not see "changed the frequency"
    And I see "10 Jan 2021 through 13 Jan 2021"
    And I see "3 Jan 2021 at 00:00"
    And the outbox includes "dates_changed"
    And the outbox does not include "frequency_changed"
    And the stored standard window starts "10 Jan 2021"
    And the capture count is "0"
    When I follow "Go to your dashboard"
    Then I see "10 Jan 2021 through 13 Jan 2021"
    And I see "3 Jan 2021 at 00:00"
    And I see "Once a month"
    And I see "Order status: Scheduled"
    When the clock is "2021-01-03T00:01:00.000Z"
    And I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then I see "10 Feb 2021 through 13 Feb 2021"
    And I see "3 Feb 2021 at 00:00"

  Scenario: Changing monthly to every 2 weeks keeps the quantity and sets the new cadence
    Given I have an active subscription
    When I open the change page
    And I choose the frequency "Every 2 weeks"
    And I continue
    And I accept the terms "cpd-gtc-2020-08"
    And I save the schedule
    Then I see "You have successfully changed the frequency of your regular delivery."
    And the outbox includes "frequency_changed"
    And the outbox does not include "dates_changed"
    When I follow "Go to your dashboard"
    Then I see "Every 2 weeks"
    And I do not see "Once a month"
    And I see "2 cartons"
    And I see "1 Jan 2021 through 4 Jan 2021"
    When the clock is "2020-12-25T00:01:00.000Z"
    And I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then I see "15 Jan 2021 through 18 Jan 2021"
    And I see "8 Jan 2021 at 00:00"

  Scenario: Five monthly cartons cannot become every 2 weeks until the count is 2
    Given I have an active subscription
    When I open the edit page
    And I continue
    And I set "Amber" cartons to "5"
    And I save the order changes
    And I open the change page
    And I choose the frequency "Every 2 weeks"
    And I continue
    Then I see "To proceed with a delivery frequency of every two weeks, you must reduce your order to a total of two cartons."
    And I am still on the change "items" step
    And the outbox does not include "frequency_changed"
    When I set "Amber" cartons to "2"
    And I continue
    And I accept the terms "cpd-gtc-2020-08"
    And I save the schedule
    Then I see "You have successfully changed the frequency of your regular delivery."
    And the stored standard order quantity of "Amber" is "2"
    When I follow "Go to your dashboard"
    Then I see "Every 2 weeks"

  Scenario: A blocked frequency change saves nothing
    Given I have an active subscription
    When I open the edit page
    And I continue
    And I set "Amber" cartons to "5"
    And I save the order changes
    And I open the change page
    And I choose the frequency "Every 2 weeks"
    And I continue
    And I open the dashboard
    Then I see "Once a month"
    And I do not see "Every 2 weeks"
    And the stored standard order quantity of "Amber" is "5"

  Scenario: Every 2 weeks can become monthly and the count can be raised in the same flow
    Given I have an active subscription every 2 weeks
    When I open the change page
    And I choose the frequency "Once a month"
    And I continue
    And I follow "Adjust quantities"
    And I set "Amber" cartons to "5"
    And I continue
    And I accept the terms "cpd-gtc-2020-08"
    And I save the schedule
    Then I see "You have successfully changed the frequency of your regular delivery."
    And the stored standard order quantity of "Amber" is "5"
    And the outbox includes "frequency_changed"
    And the outbox includes "order_changed"
    When I follow "Go to your dashboard"
    Then I see "Once a month"
    And I see "5 cartons"

  Scenario: Saving without the terms is blocked
    Given I have an active subscription
    When I open the change page
    And I continue
    And I enter the regular start date "2021-01-10"
    And I save the schedule
    Then I see "Accept the terms to save your changes."
    And I am still on the change "date" step
    And the outbox does not include "dates_changed"
    And the stored standard window starts "1 Jan 2021"

  Scenario Outline: An unusable regular start is refused
    Given I have an active subscription
    When I open the change page
    And I continue
    And I enter the regular start date "<date>"
    And I accept the terms "cpd-gtc-2020-08"
    And I save the schedule
    Then I see "<message>"
    And I am still on the change "date" step
    And the stored standard window starts "1 Jan 2021"

    Examples:
      | date       | message                                         |
      | 2020-12-07 | Choose a start date at least 7 days from now.   |
      | 2021-01-29 | Choose a day between 1 and 28 of the month.     |
      | next week  | Enter the date as yyyy-mm-dd.                   |

  Scenario: A change after the cut-off applies to the next cycle only
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then I see "Order status: Processing"
    When I follow "Edit frequency and dates"
    And I choose the frequency "Every 2 weeks"
    And I continue
    And I enter the regular start date "2021-02-10"
    And I accept the terms "cpd-gtc-2020-08"
    And I save the schedule
    Then I see "You have successfully changed the frequency of your regular delivery."
    And the outbox includes "frequency_changed"
    And the outbox includes "dates_changed"
    When I follow "Go to your dashboard"
    Then I see "Order status: Processing"
    And I see "Once a month"
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I see "Amount charged: £99.00"
    And the capture count is "1"
    When the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then I see "Order status: Scheduled"
    And I see "Every 2 weeks"
    And I see "10 Feb 2021 through 13 Feb 2021"
    And I see "3 Feb 2021 at 00:00"

  Scenario: After the cut-off a start inside the locked delivery is refused
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And I open the change page
    And I continue
    And I enter the regular start date "2021-01-03"
    And I accept the terms "cpd-gtc-2020-08"
    And I save the schedule
    Then I see "Choose a date after your current delivery."
    And the stored standard window starts "1 Jan 2021"
    And the outbox does not include "dates_changed"

  Scenario: A customer without a subscription cannot change the schedule
    When I open the change page
    Then I see "You do not have a subscription yet."
    And I do not see "Save schedule"
