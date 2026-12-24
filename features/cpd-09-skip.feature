# CPD-09 — Skip within 90 days
# Behavior source: features/subscriptions-vertical-slices.md (CPD-09). Copy from PDF p.36, p.37, p.38.
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z. The first window is
# 1 Jan 2021 through 4 Jan 2021 (cut-off 25 Dec 2020 at 00:00 Europe/London).
# The skip page is /skip, reached from /reschedule through the link "Skip this delivery".
# Choices are radio buttons labelled "<length>, resume <date>"; the button is "Skip delivery".
# A skip cancels the open order (reason skip) and schedules the order on the resume date.
# Gap rule: resume start minus the start of the last Delivered order's window is at most 90 days.
# With no delivered order yet, the gap is measured from the skipped order's own standard start.
# A restricted choice is hidden. If a choice is hidden the consecutive-skip warning shows.
# If no choice remains, the refusal and near-maximum notes show instead of the form.
# Reschedule (CPD-08) also keeps the new start within 90 days of the last delivery.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Skip within 90 days
  A customer skips the next delivery for one or two periods. The skipped occurrence is
  cancelled, the cadence resumes on its own, and no gap exceeds 90 days.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: The skip page offers monthly lengths with their resume dates
    Given I have an active subscription
    When I open the reschedule page
    And I follow "Skip this delivery"
    Then I see "1 month, resume 1 Feb 2021"
    And I see "2 months, resume 1 Mar 2021"
    And I do not see "3 months"
    And I do not see "You have already skipped delivery."

  Scenario: Skipping 1 month resumes in February and the cadence continues
    Given I have an active subscription
    When I open the skip page
    And I choose the skip length "1 month"
    And I confirm the skip
    Then I see "Your request to skip a delivery was successful. Please see below for the revised dates for your next delivery."
    And I see "1 Feb 2021 through 4 Feb 2021"
    And I see "25 Jan 2021 at 00:00"
    And the outbox includes "skip_confirmed"
    And the stored orders are "Cancelled, Scheduled"
    And the cancelled order reason is "skip"
    And the stored status is "Active"
    And the capture count is "0"
    When I follow "Go to your dashboard"
    Then I see "1 Feb 2021 through 4 Feb 2021"
    And I see "Order status: Scheduled"
    And I see "Amber"
    And I see "2 cartons"
    And I see "£99.00"
    When the clock is "2021-01-25T00:01:00.000Z"
    And I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then I see "1 Mar 2021 through 4 Mar 2021"
    And I see "22 Feb 2021 at 00:00"

  Scenario: Skipping 2 months resumes in March
    Given I have an active subscription
    When I open the skip page
    And I choose the skip length "2 months"
    And I confirm the skip
    Then I see "1 Mar 2021 through 4 Mar 2021"
    And I see "22 Feb 2021 at 00:00"
    And the stored orders are "Cancelled, Scheduled"
    And the outbox includes "skip_confirmed"

  Scenario: After the cut-off skip is refused and nothing changes
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And I open the skip page
    Then I see "This order is being processed and cannot be changed."
    And I do not see "resume"
    And the stored orders are "Processing"
    And the outbox does not include "skip_confirmed"

  Scenario: Near the 90-day cap the choices are restricted and past it skip is refused
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I open the skip page
    Then I see "1 month, resume 1 Mar 2021"
    And I see "2 months, resume 1 Apr 2021"
    When I choose the skip length "1 month"
    And I confirm the skip
    Then I see "1 Mar 2021 through 4 Mar 2021"
    When I open the skip page
    Then I see "1 month, resume 1 Apr 2021"
    And I do not see "2 months"
    And I see "You have already skipped delivery. Please note that you are only able to skip a maximum of 90 consecutive days."
    When I choose the skip length "1 month"
    And I confirm the skip
    Then I see "1 Apr 2021 through 4 Apr 2021"
    When I open the skip page
    Then I see "You've delayed delivery for the maximum of 90 days. Your service needs to resume for a minimum of one delivery before you can skip or reschedule again."
    And I see "You have already skipped the maximum number of deliveries. However you may still reschedule your next delivery within the 90-day period."
    And I do not see "resume 1 May 2021"
    And I do not see "Skip delivery"
    And the stored orders are "Delivered, Cancelled, Cancelled, Scheduled"

  Scenario: Reschedule after skips stays within 90 days of the last delivery
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I open the skip page
    And I choose the skip length "2 months"
    And I confirm the skip
    And I open the reschedule page
    And I enter the new start date "2021-04-08"
    And I save the new date
    Then I see "This delivery has reached the maximum delay."
    When I enter the new start date "2021-03-25"
    And I save the new date
    Then I see "25 Mar 2021 through 28 Mar 2021"
    And I see "18 Mar 2021 at 00:00"

  Scenario: Bi-weekly skip offers 2, 4, 6, and 8 weeks
    Given I have an active subscription every 2 weeks
    When I open the skip page
    Then I see "2 weeks, resume 15 Jan 2021"
    And I see "4 weeks, resume 29 Jan 2021"
    And I see "6 weeks, resume 12 Feb 2021"
    And I see "8 weeks, resume 26 Feb 2021"
    When I choose the skip length "8 weeks"
    And I confirm the skip
    Then I see "26 Feb 2021 through 1 Mar 2021"
    And I see "19 Feb 2021 at 00:00"
    And the stored orders are "Cancelled, Scheduled"

  Scenario: A bi-weekly choice that would pass 90 days is hidden
    Given I have an active subscription every 2 weeks
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I open the skip page
    And I choose the skip length "8 weeks"
    And I confirm the skip
    And I open the skip page
    Then I see "2 weeks, resume 26 Mar 2021"
    And I do not see "4 weeks"
    And I do not see "8 weeks"
    And I see "You have already skipped delivery. Please note that you are only able to skip a maximum of 90 consecutive days."
