# UI-07 — Dashboard
# Behavior source: features/subscriptions-vertical-slices.md (UI-07). Wireframes docs/wireframes/p-17.png, p-24.png,
# p-26.png, p-32.png, p-37.png.
# After the simulator reset, the clock is 2020-12-01T00:00:00.000Z. The active subscription is monthly Amber x2,
# window 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00.
# "the status badge says X" checks that X is alone in its own element. The coloured dot is CSS and has no text.
# The tabs are links: My order (/dashboard), Order history (/history), My Details (/details), Help (/help).
# The current tab has aria-current="page". Each tab name appears once on the page.
# Action notices have role="status". Error notices have role="alert".
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Dashboard
  A subscriber sees the next delivery, its contents, and its cost at a glance.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: The active dashboard shows its regions in wireframe order
    Given I have an active subscription
    When I open the dashboard
    Then I see "My Deliveries"
    And the status badge says "Active"
    And the dashboard regions are in this order:
      | region         |
      | Next delivery  |
      | Tabs           |
      | Cartons        |
      | Schedule       |
      | Order total    |
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I see "25 Dec 2020 at 00:00"
    And I see "Reschedule or skip"

  Scenario: The My order tab is current and each tab appears once
    Given I have an active subscription
    When I open the dashboard
    Then the tab "My order" is current
    And there is exactly one link "Order history"
    And there is exactly one link "My Details"
    And there is exactly one link "Help"

  Scenario: The carton tiles include the free cleaning sticks
    Given I have an active subscription
    When I open the dashboard
    Then I see a carton tile "Amber" with "2 cartons"
    And I see a carton tile "IQOS cleaning sticks" with "Free"
    And I see "Edit order"
    And I see "Edit frequency and dates"

  Scenario: The order total shows the breakdown
    Given I have an active subscription
    When I open the dashboard
    Then I see "Standard price"
    And I see "£100.00"
    And I see "Best-price commitment"
    And I see "−£5.00"
    And I see "Estimated total"
    And I see "£99.00"

  Scenario: An out-of-stock hold shows the badge and an announced action notice
    Given I have an active subscription with Amber and Yellow
    And the stock of "Yellow" is "0"
    When I open the dashboard
    Then the status badge says "OnHold"
    And an action notice says "Yellow HEETs are currently out of stock and your order can’t be delivered. You can keep the same items for your next delivery, or choose another flavour."

  Scenario: A declined payment shows an announced error notice
    Given I have a declined payment hold
    When I open the dashboard
    Then the status badge says "OnHold"
    And an error notice says "Your payment was unsuccessful. To resume service, please update your payment details."

  Scenario: An inactive subscription shows the Reactivate card
    Given I have an active subscription
    When I open the cancel page
    And I confirm the cancellation
    And I open the dashboard
    Then the status badge says "Inactive"
    And I see "Reactivate"

  Scenario: A paused subscription shows the Resume card
    Given I have an active subscription
    When I open the pause page
    And I confirm the pause
    And I open the dashboard
    Then the status badge says "Paused"
    And I see "Resume subscription"

  Scenario: A customer without a subscription sees the promo tile
    When I open the dashboard
    Then I see "You do not have a subscription yet."
    And I see "Set up a regular delivery"
    And I do not see "Estimated total"

  @visual
  Scenario: The active dashboard matches its baseline at desktop width
    Given I have an active subscription
    When I open the dashboard
    Then the page matches baseline "dashboard-active" at "desktop"

  @visual
  Scenario: The active dashboard matches its baseline at mobile width
    Given I have an active subscription
    When I open the dashboard
    Then the page matches baseline "dashboard-active" at "mobile"
