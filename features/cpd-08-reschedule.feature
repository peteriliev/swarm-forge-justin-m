# CPD-08 — Reschedule the next delivery by up to a week
# Behavior source: features/subscriptions-vertical-slices.md (CPD-08).
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z. The first window is
# 1 Jan 2021 through 4 Jan 2021 and its cut-off is 25 Dec 2020 at 00:00 (Europe/London).
# The reschedule page is /reschedule. It has a field labelled "New start date" (ISO yyyy-mm-dd, validated
# on the server) and a button "Save new date". A saved date redirects to /reschedule/confirmation.
# Rules: the new start is within 7 days before or after the ORIGINAL start of this cycle (1 Jan 2021);
# the order's own cut-off (7 days before the new start) must still be in the future;
# the standard recurrence does not move; after cut-off nothing changes.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Reschedule the next delivery by up to a week
  A customer moves the next delivery up to 7 days either way before its cut-off,
  without changing the usual recurrence.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: The dashboard offers reschedule before cut-off and states the allowed range
    Given I have an active subscription
    When I open the dashboard
    And I follow "Reschedule or skip"
    Then I see "New start date"
    And I see "You can move this delivery to a start between 25 Dec 2020 and 8 Jan 2021."
    And I do not see "Skip for"

  Scenario: Moving the delivery a week later succeeds
    Given I have an active subscription
    When I open the reschedule page
    And I enter the new start date "2021-01-08"
    And I save the new date
    Then I see "Your next delivery has been successfully rescheduled. Please see your revised dates below."
    And I see "8 Jan 2021 through 11 Jan 2021"
    And I see "1 Jan 2021 at 00:00"
    And the outbox includes "reschedule_confirmed"
    And the stored standard window starts "1 Jan 2021"
    When I follow "Go to your dashboard"
    Then I see "8 Jan 2021 through 11 Jan 2021"
    And I see "1 Jan 2021 at 00:00"
    And I do not see "1 Jan 2021 through 4 Jan 2021"
    And I see "Order status: Scheduled"

  Scenario: Moving the delivery a week earlier succeeds
    Given I have an active subscription
    When I open the reschedule page
    And I enter the new start date "2020-12-25"
    And I save the new date
    Then I see "25 Dec 2020 through 28 Dec 2020"
    And I see "18 Dec 2020 at 00:00"
    And the outbox includes "reschedule_confirmed"

  Scenario Outline: Moving by 8 days is rejected
    Given I have an active subscription
    When I open the reschedule page
    And I enter the new start date "<date>"
    And I save the new date
    Then I see "This delivery has reached the maximum delay. A delivery must be completed before you can skip or reschedule again."
    And I see "New start date"
    And the outbox does not include "reschedule_confirmed"
    When I open the dashboard
    Then I see "1 Jan 2021 through 4 Jan 2021"
    And I see "25 Dec 2020 at 00:00"

    Examples:
      | date       |
      | 2021-01-09 |
      | 2020-12-24 |

  Scenario: A start whose cut-off has already passed is rejected
    Given I have an active subscription
    And the clock is "2020-12-20T00:00:00.000Z"
    When I open the reschedule page
    And I enter the new start date "2020-12-25"
    And I save the new date
    Then I see "Choose a start date at least 7 days from now."
    And the outbox does not include "reschedule_confirmed"
    When I open the dashboard
    Then I see "1 Jan 2021 through 4 Jan 2021"

  Scenario: Rescheduling again stays inside the original week
    Given I have an active subscription
    When I open the reschedule page
    And I enter the new start date "2021-01-08"
    And I save the new date
    And I open the reschedule page
    And I enter the new start date "2021-01-04"
    And I save the new date
    Then I see "4 Jan 2021 through 7 Jan 2021"
    When I open the reschedule page
    And I enter the new start date "2021-01-09"
    And I save the new date
    Then I see "This delivery has reached the maximum delay."
    When I open the dashboard
    Then I see "4 Jan 2021 through 7 Jan 2021"

  Scenario: After the cut-off reschedule is unavailable and the window does not change
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then I do not see "Reschedule or skip"
    And I see "1 Jan 2021 through 4 Jan 2021"
    When I open the reschedule page
    Then I see "This order is being processed and cannot be changed."
    And I do not see "New start date"
    And the open order status is "Processing"

  Scenario: The next order after a rescheduled monthly delivery keeps the standard dates
    Given I have an active subscription
    When I open the reschedule page
    And I enter the new start date "2021-01-08"
    And I save the new date
    And the clock is "2021-01-01T00:01:00.000Z"
    And I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then I see "1 Feb 2021 through 4 Feb 2021"
    And I see "25 Jan 2021 at 00:00"
    And the stored orders are "Delivered, Scheduled"

  Scenario: A bi-weekly delivery uses the same 7 day rule and keeps the standard recurrence
    Given I have an active subscription every 2 weeks
    When I open the reschedule page
    And I enter the new start date "2021-01-05"
    And I save the new date
    Then I see "5 Jan 2021 through 8 Jan 2021"
    And I see "29 Dec 2020 at 00:00"
    When I open the reschedule page
    And I enter the new start date "2021-01-09"
    And I save the new date
    Then I see "This delivery has reached the maximum delay."
    When the clock is "2020-12-29T00:01:00.000Z"
    And I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then I see "Every 2 weeks"
    And I see "15 Jan 2021 through 18 Jan 2021"
    And I see "8 Jan 2021 at 00:00"
