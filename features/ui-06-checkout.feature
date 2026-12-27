# UI-06 — Checkout and confirmation
# Behavior source: features/subscriptions-vertical-slices.md (UI-06). Wireframe docs/wireframes/p-15.png.
# Checkout sections are numbered 1. Delivery, 2. Payment, 3. Review. Payment method cards carry text brand marks.
# The best-price commitment block on review is a <details> element. There is no promo-code field.
# With JavaScript on, Place order is disabled until the terms box is checked. With JavaScript off, the server refuses
# a placement without the terms (CPD-01).
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Checkout and confirmation
  A customer checks out through numbered sections and sees a clear
  confirmation.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: Checkout shows numbered sections
    Given I have reached checkout details
    Then I see "1. Delivery"
    And the current step is "1. Delivery"

  Scenario: Review shows the summary card, the breakdown, and no promo code
    Given I am on the review page with marketing left unchecked
    Then the current step is "3. Review"
    And I see "Once a month"
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I see "Estimated total"
    And I see "£99.00"
    And I do not see "promo code"
    And I do not see "processed immediately"

  @js
  Scenario: Place order is disabled until the terms are accepted
    Given I am on the review page with marketing left unchecked
    And the page has finished hydrating
    Then the button "Place order" is disabled
    When I accept the terms "cpd-gtc-2020-08"
    Then the button "Place order" is enabled
    When I place the order
    Then I see "Order confirmed"
    And the browser console has no errors

  Scenario: Confirmation shows the reference and a summary
    Given I am on the review page with marketing left unchecked
    When I accept the terms "cpd-gtc-2020-08"
    And I place the order
    Then I see "Order confirmed"
    And I see "SUB-00000001"
    And I see "£99.00"
    And I see "Go to your dashboard"

  @visual
  Scenario: The review page matches its baseline at desktop width
    Given I am on the review page with marketing left unchecked
    Then the page matches baseline "checkout-review" at "desktop"

  @visual
  Scenario: The review page matches its baseline at mobile width
    Given I am on the review page with marketing left unchecked
    Then the page matches baseline "checkout-review" at "mobile"
