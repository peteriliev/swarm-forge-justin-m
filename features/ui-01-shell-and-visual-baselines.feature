# UI-01 — Shell, tokens, and visual baselines
# Behavior source: features/subscriptions-vertical-slices.md (UI-01). Wireframes docs/wireframes/p-10.png and p-17.png.
# After the simulator reset, the clock is 2020-12-01T00:00:00.000Z (00:00 Europe/London).
# Every page has one shell: header with the "IQOS" wordmark, a skip link to #main, one main region with id "main",
# and a footer (contentinfo) with the adult notice. Routes do not render their own <main>.
# @visual scenarios run only in the `visual` Playwright project, inside mcr.microsoft.com/playwright:v1.66.1-noble.
# "desktop" is 1280 px wide and "mobile" is 390 px wide. Animations are disabled and the caret is hidden.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Shell, tokens, and visual baselines
  Every page shares one subscription shell, and the landing page looks like
  the wireframes at desktop and at mobile width.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: The landing page has exactly one main region
    When I open the landing page
    Then the page has exactly one main region
    And the header shows the wordmark "IQOS"

  Scenario: The dashboard has exactly one main region
    Given I have an active subscription
    When I open the dashboard
    Then the page has exactly one main region

  Scenario: The skip link is the first control and targets the main content
    When I open the landing page
    Then the first focusable control is the link "Skip to main content"
    And the link "Skip to main content" targets the main region

  Scenario: The adult notice is in the footer on every journey page
    When I open the landing page
    Then the footer says "These products are not risk-free and are addictive. For adult use only."
    When I follow "Set up your subscription"
    Then the footer says "These products are not risk-free and are addictive. For adult use only."

  Scenario: The landing page keeps its promise and one call to action
    When I open the landing page
    Then I see "Set up your order once and receive it on a regular cadence."
    And I see "Set up your subscription"

  @visual
  Scenario: The landing page matches its baseline at desktop width
    When I open the landing page
    Then the page matches baseline "landing" at "desktop"

  @visual
  Scenario: The landing page matches its baseline at mobile width
    When I open the landing page
    Then the page matches baseline "landing" at "mobile"
