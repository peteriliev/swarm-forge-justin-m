# CPD-02 — No subscription, and only one
# Behavior source: features/subscriptions-vertical-slices.md (CPD-02).
# NoStatus is the absence of a row. The promo tile links to the landing page.
# A stored subscription of any status blocks a second row.
# Wording follows PDF p.38, with "subscription" in place of the toolbox name.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: No subscription, and only one
  A fixture customer with no subscription sees a way in. A fixture customer
  who already has one subscription is stopped, and no second row is created.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: No subscription shows a promo tile and no price
    When I open the dashboard
    Then I see "You do not have a subscription yet."
    And I see "Set up a regular delivery"
    And I do not see "Estimated total"
    And I do not see "Standard price"
    And I do not see "Best-price commitment"
    And I do not see "Consumables Premium Delivery"
    When I follow "Set up a regular delivery"
    Then I see "Set up your order once and receive it on a regular cadence."
    When I follow "Set up your subscription"
    Then I see "HEETS"

  Scenario Outline: An existing subscription cannot be created again
    Given I have an active subscription
    And the subscription status is "<status>"
    When I open the landing page
    Then I see "Set up your order once and receive it on a regular cadence."
    And I see "Set up your subscription"
    When I follow "Set up your subscription"
    Then I see "It looks like you already have a subscription set up."
    And I see "if you'd like a change, you can change your order."
    And I do not see "Consumables Premium Delivery"
    And I do not see "HEETS"
    And I do not see "Continue"
    When I follow "Change your order"
    Then I see "SUB-00000001"
    And I see "<status>"
    And the stored status is "<status>"
    And the stored subscription count is "1"
    And the capture count is "0"
    And the outbox is "subscription_confirmed"

    Examples:
      | status   |
      | Active   |
      | Paused   |
      | OnHold   |
      | Inactive |
