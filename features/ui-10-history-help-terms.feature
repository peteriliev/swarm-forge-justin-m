# UI-10 — History, help, and terms
# Behavior source: features/subscriptions-vertical-slices.md (UI-10). Wireframes docs/wireframes/p-27.png, p-29.png, p-40.png.
# After the simulator reset, the clock is 2020-12-01T00:00:00.000Z. The active subscription is monthly Amber x2.
# History rows stay <details> elements. The summary shows the window, the status in its own element, and the total.
# The chevron is CSS and has no text. Help questions stay <details> elements. Terms stay ol > li with a heading and a paragraph.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: History, help, and terms
  A subscriber looks back at orders and finds answers inside the same
  dashboard view.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: History shows the dashboard header with its tab current
    Given I have an active subscription
    When I open the dashboard
    And I follow "Order history"
    Then I see "My Deliveries"
    And the tab "Order history" is current
    And there is exactly one link "Order history"

  Scenario: The history status sits alone in its own element
    Given I have an active subscription
    When I open the history page
    Then the history row "1 Jan 2021 through 4 Jan 2021" has the status "Scheduled"

  Scenario: Help shows the dashboard header with its tab current
    Given I have an active subscription
    When I open the dashboard
    And I follow "Help"
    Then the tab "Help" is current
    And I see "Managing my account"
    And I see "Pricing and payment"
    And I see "Cancel subscription"
    And I see "Contact support"
    And I see "Terms and conditions"

  Scenario: The terms page keeps its numbered headings and shows the version
    When I open the terms page
    Then I see "cpd-gtc-2020-08"
    And the terms list has 15 numbered headings

  @visual
  Scenario: History matches its baseline at desktop width
    Given I have an active subscription
    When I open the history page
    Then the page matches baseline "history" at "desktop"

  @visual
  Scenario: History matches its baseline at mobile width
    Given I have an active subscription
    When I open the history page
    Then the page matches baseline "history" at "mobile"
