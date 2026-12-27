# UI-05 — Calendar date picker
# Behavior source: features/subscriptions-vertical-slices.md (UI-05). Wireframes docs/wireframes/p-14.png, p-20.png, p-22.png.
# After the simulator reset, the clock is 2020-12-01T00:00:00.000Z. The only offered start is 1 Jan 2021, window 1–4 Jan.
# Reschedule from 1–4 Jan allows starts from 25 Dec 2020 through 8 Jan 2021, which crosses December into January.
# The presenter emits CalendarView. On the start-date step, allowed starts are radios and other days are plain text.
# Each start radio's label contains the full date, for example "1 Jan 2021".
# On reschedule and regular dates the grid has no inputs: allowed days are marked as allowed, and the labelled field
# "New start date" stays the form control (CPD-08 submits out-of-range dates to prove the refusal).
# The window days are marked as the delivery window. The calendar is not hydrated.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Calendar date picker
  A customer picks dates on a month calendar with the delivery window
  highlighted.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: The start-date step shows a January calendar with one selectable day
    When I open the start-date step
    Then I see the calendar month "January 2021"
    And the only start date offered is "1 Jan 2021"
    And the day "15" of "January 2021" is not selectable
    And I see "Later deliveries use the same dates."

  Scenario: The chosen window is marked across its days
    When I open the start-date step
    Then the days "1, 2, 3, 4" of "January 2021" are marked as the delivery window

  Scenario: The reschedule calendar spans December and January and marks the allowed range
    Given I have an active subscription
    When I open the reschedule page
    Then I see the calendar month "December 2020"
    And I see the calendar month "January 2021"
    And the calendar has no form inputs
    And the day "25" of "December 2020" is marked as allowed
    And the day "8" of "January 2021" is marked as allowed
    And the day "24" of "December 2020" is not marked as allowed
    And the day "9" of "January 2021" is not marked as allowed
    And the days "1, 2, 3, 4" of "January 2021" are marked as the delivery window
    And I see "New start date"

  Scenario: A date typed in the labelled field is saved and the calendar moves the window
    Given I have an active subscription
    When I open the reschedule page
    And I enter the new start date "2021-01-08"
    And I save the new date
    Then I see "8 Jan 2021 through 11 Jan 2021"

  Scenario: The regular-date step shows the calendar above its labelled field
    Given I have an active subscription
    When I open the change page
    And I continue
    Then I see the calendar month "January 2021"
    And the calendar has no form inputs
    And I see "Regular start date"
