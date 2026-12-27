# UI-04 — Configurator cards, tiles, and live estimate
# Behavior source: features/subscriptions-vertical-slices.md (UI-04). Wireframes docs/wireframes/p-14.png, p-21.png, p-22.png.
# After the simulator reset, the clock is 2020-12-01T00:00:00.000Z. Default draft: HEETS, Once a month, Amber x2 (£99.00).
# Amber x3 is £146.50 (standard £150.00, commitment −£7.50, subtotal £142.50, tax £4.00).
# The step bar marks the current step with aria-current="step". Type and frequency are fieldsets with legends.
# The − and + buttons render only after hydration. With JavaScript off, "Update estimate" posts the form.
# With JavaScript on, a change posts to the same route action with intent=update through a fetcher. No navigation.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Configurator cards, tiles, and live estimate
  A customer configures the delivery with cards and flavour tiles and sees
  the estimate as they go.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: The step bar marks the current configurator step
    When I open the type step
    Then the current step is "1"
    When I continue
    Then the current step is "2"
    When I continue
    Then the current step is "3"

  Scenario: Type and frequency cards show their hints
    When I open the type step
    Then I see "HEETS"
    And I see "VEEV"
    And I see "Up to 5 cartons"
    When I continue
    Then I see "2–5 cartons"
    And I see "2 cartons only"

  Scenario: A flavour tile shows the standard and commitment prices
    When I open the items step with product types "HEETS"
    Then the tile "Amber" shows the standard price "£50.00" struck through
    And the tile "Amber" shows the commitment price "£47.50"

  Scenario: An out-of-stock tile has no enabled carton control
    Given the stock of "Yellow" is "0"
    When I open the items step with product types "HEETS"
    Then the tile "Yellow" says "Out of stock"
    And the tile "Yellow" has no enabled carton control

  Scenario: The estimate footer shows the running count without JavaScript
    When I open the items step with product types "HEETS"
    Then the estimate footer says "2 / 5 cartons max"
    And the estimate footer says "£99.00"
    When I set "Amber" cartons to "3"
    And I update the estimate
    Then the estimate footer says "3 / 5 cartons max"
    And the estimate footer says "£146.50"

  @js
  Scenario: Pressing plus updates the estimate without leaving the page
    When I open the items step with product types "HEETS"
    And the page has finished hydrating
    And I press "+" on the tile "Amber"
    Then the estimate footer says "3 / 5 cartons max"
    And the estimate footer says "£146.50"
    And the page did not navigate
    And the browser console has no errors

  Scenario: Edit order reuses the step bar and the type cards
    Given I have an active subscription
    When I open the dashboard
    And I follow "Edit order"
    Then the current step is "1"
    And the product types are grouped under a visible legend

  @visual
  Scenario: The items step matches its baseline at desktop width
    When I open the items step with product types "HEETS, VEEV"
    Then the page matches baseline "configure-items" at "desktop"

  @visual
  Scenario: The items step matches its baseline at mobile width
    When I open the items step with product types "HEETS, VEEV"
    Then the page matches baseline "configure-items" at "mobile"
