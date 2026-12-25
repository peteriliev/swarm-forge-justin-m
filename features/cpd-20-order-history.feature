# CPD-20 — Order history
# Behavior source: features/subscriptions-vertical-slices.md (CPD-20). PDF p.26 and p.27.
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z: monthly, Amber x2, first window
# 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00 (Europe/London). Amber x2 is £99.00 at the standard
# catalogue (standard £100.00, best-price commitment −£5.00, subtotal £95.00, tax £4.00, shipping Free).
# Flow: dashboard link "Order history" -> /history. Each row is a <details> element: the summary line shows the
# window, the status and the total, and the opened row shows the lines and the price breakdown. A captured order
# (payment Paid or Refunded) shows "Total charged <GBP>" from its stored snapshot. Every other order shows
# "Estimated total <GBP>" computed from the current catalogue. Rows are sorted by window start, newest first; for the
# same window the later-created order comes first. The first view lists 8 rows. The link "Load more" (to
# /history?all=1, no JavaScript) shows every row and is absent when there are 8 rows or fewer.
# "I complete N deliveries" repeats N times: set the clock to 00:01Z on the cut-off day of the open window, open the
# dashboard (capture), send the delivery events "dispatch" and "delivered". Use it on a bi-weekly subscription.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Order history
  A customer checks what was ordered, charged and delivered.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: A customer without a subscription has no deliveries yet
    When I open the history page
    Then I see "You have no deliveries yet."
    And I do not see "Load more"

  Scenario: Orders are listed newest first with the next Scheduled order and the captured total
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I follow "Order history"
    Then the history lists these orders in order:
      | window                        | status    | total                   |
      | 1 Feb 2021 through 4 Feb 2021 | Scheduled | Estimated total £99.00  |
      | 1 Jan 2021 through 4 Jan 2021 | Delivered | Total charged £99.00    |

  Scenario: Opening a row shows the lines and the price breakdown
    Given I have an active subscription
    When I open the history page
    And I expand the history row "1 Jan 2021 through 4 Jan 2021"
    Then I see "Amber"
    And I see "2 cartons"
    And I see "IQOS cleaning sticks"
    And I see "Standard price"
    And I see "£100.00"
    And I see "Best-price commitment"
    And I see "−£5.00"
    And I see "Subtotal"
    And I see "£95.00"
    And I see "Tax"
    And I see "£4.00"
    And I see "Shipping"
    And I see "Free"
    And I see "Estimated total £99.00"

  Scenario: A delivered row keeps its captured prices when the catalogue changes
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And the catalogue price of "heets-amber" is "5000" RSP and "4500" commitment
    And I open the history page
    Then the history lists these orders in order:
      | window                        | status    | total                   |
      | 1 Feb 2021 through 4 Feb 2021 | Scheduled | Estimated total £94.00  |
      | 1 Jan 2021 through 4 Jan 2021 | Delivered | Total charged £99.00    |

  Scenario: A skipped order appears as Cancelled
    Given I have an active subscription
    When I open the skip page
    And I choose the skip length "1 month"
    And I confirm the skip
    And I open the history page
    Then the history lists these orders in order:
      | window                        | status    | total                  |
      | 1 Feb 2021 through 4 Feb 2021 | Scheduled | Estimated total £99.00 |
      | 1 Jan 2021 through 4 Jan 2021 | Cancelled | Estimated total £99.00 |

  Scenario: An undelivered order appears with its status and the amount that was captured
    Given I have a dispatched order
    When the delivery event "failed" is sent
    And I open the history page
    Then the history lists these orders in order:
      | window                        | status      | total                |
      | 1 Jan 2021 through 4 Jan 2021 | Undelivered | Total charged £99.00 |

  Scenario: A cancelled subscription can still open its history
    Given I have an active subscription
    When I open the cancel page
    And I confirm the cancellation
    And I follow "My account"
    And I follow "Order history"
    Then the history lists these orders in order:
      | window                        | status    | total                  |
      | 1 Jan 2021 through 4 Jan 2021 | Cancelled | Estimated total £99.00 |

  Scenario: Another customer's orders are not listed
    Given I have an active subscription
    And I am fixture customer "cust-other"
    When I open the history page
    Then I see "You have no deliveries yet."
    And I do not see "Amber"

  Scenario: Eight orders fit on the first view without Load more
    Given I have an active subscription every 2 weeks
    And I complete 7 deliveries
    When I open the history page
    Then the history shows 8 rows
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I do not see "Load more"

  Scenario: More than eight orders show eight rows and Load more reveals the rest
    Given I have an active subscription every 2 weeks
    And I complete 8 deliveries
    When I open the history page
    Then the history shows 8 rows
    And the history lists these orders in order:
      | window                          | status    | total                  |
      | 23 Apr 2021 through 26 Apr 2021 | Scheduled | Estimated total £99.00 |
      | 9 Apr 2021 through 12 Apr 2021  | Delivered | Total charged £99.00   |
    And I do not see "1 Jan 2021 through 4 Jan 2021"
    And I see "Load more"
    When I follow "Load more"
    Then the history shows 9 rows
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I do not see "Load more"
