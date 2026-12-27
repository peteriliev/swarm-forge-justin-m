# UI-02 — Hydration and the client-bundle guard
# Behavior source: features/subscriptions-vertical-slices.md (UI-02).
# @js scenarios run only in the `js` Playwright project, with JavaScript on. Every other scenario runs with JavaScript off.
# "the next page request fails unexpectedly" primes a test seam that is mounted only when SUBSCRIPTIONS_TEST_SEAMS=1.
# The error id is created on the server. The page shows "Something went wrong." and the id, and no stack trace.
# The lint rule and the postbuild bundle grep are covered by unit tests, not by this file.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Hydration and the client-bundle guard
  Pages hydrate when JavaScript is on, and nothing breaks when it is off.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  @js
  Scenario: A customer reaches the configurator with JavaScript on and no console errors
    When I open the landing page
    And the page has finished hydrating
    And I follow "Set up your subscription"
    Then I see "HEETS"
    And the browser console has no errors

  @js
  Scenario: The dashboard hydrates without a mismatch
    Given I have an active subscription
    When I open the dashboard
    And the page has finished hydrating
    Then I see "Active"
    And the browser console has no errors

  Scenario: An unexpected failure shows the generic page with an error id and no stack
    Given the next page request fails unexpectedly
    When I open the dashboard
    Then I see "Something went wrong."
    And I see an error id
    And the page does not contain a stack trace

  @js
  Scenario: The error id stays the same after the page hydrates
    Given the next page request fails unexpectedly
    When I open the dashboard
    And I note the error id
    And the page has finished hydrating
    Then the error id is unchanged
    And the browser console has no hydration errors

  Scenario: The terms page still shows the terms version
    When I open the terms page
    Then I see "cpd-gtc-2020-08"
