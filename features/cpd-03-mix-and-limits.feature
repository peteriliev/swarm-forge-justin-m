# CPD-03 — Mix types, flavours, and carton limits
# Behavior source: features/subscriptions-vertical-slices.md (CPD-03).
# Defaults on entry stay HEETS selected and Amber x2, so CPD-01's path is unchanged.
# Quantities are number fields labelled "<Flavour> cartons". "Update estimate" re-renders
# the items step with the running count and estimate, without client JavaScript.
# Cleaning sticks stay at quantity 1 and are not counted toward the limits.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Mix types, flavours, and carton limits
  A fixture customer combines HEETS and VEEV flavours within the monthly limits
  of 2 to 5 paid cartons. Invalid selections block Continue with a visible message.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: Step 1 offers HEETS and VEEV and requires a type
    When I open the landing page
    And I follow "Set up your subscription"
    Then I see "HEETS"
    And I see "VEEV"
    When I deselect the product type "HEETS"
    And I continue
    Then I see "Select at least one product type."
    And I am still on the "type" step

  Scenario: A selected type with no cartons blocks the items step
    When I open the items step with product types "HEETS, VEEV"
    And I set "Classic Auburn" cartons to "0"
    And I continue
    Then I see "Choose at least one carton for each product type you select."
    And I am still on the "items" step

  Scenario Outline: The order total must be within the monthly limits
    When I open the items step with product types "HEETS"
    And I set "Amber" cartons to "<cartons>"
    And I update the estimate
    Then I see "<count>"
    When I continue
    Then I see "A minimum of 2 cartons and a maximum of 5 cartons apply to the whole order."
    And I am still on the "items" step

    Examples:
      | cartons | count                |
      | 1       | 1 / 5 cartons max    |
      | 6       | 6 / 5 cartons max    |

  Scenario Outline: The limits themselves are accepted
    When I open the items step with product types "HEETS"
    And I set "Amber" cartons to "<cartons>"
    And I continue
    Then the only start date offered is "1 Jan 2021"

    Examples:
      | cartons |
      | 2       |
      | 5       |

  Scenario: An out-of-stock flavour is visible and cannot be added
    Given the stock of "Yellow" is "0"
    When I open the items step with product types "HEETS"
    Then I see "Yellow"
    And I see "Out of stock"
    And "Yellow" is not selectable
    And "Amber" is selectable
    And "Turquoise" is selectable

  Scenario: The wireframe mix is estimated and can be ordered
    When I open the items step with product types "HEETS, VEEV"
    And I set "Amber" cartons to "2"
    And I set "Yellow" cartons to "1"
    And I set "Classic Auburn" cartons to "2"
    And I update the estimate
    Then I see "5 / 5 cartons max"
    And I see "Standard price"
    And I see "£190.00"
    And I see "−£11.50"
    And I see "£178.50"
    And I see "£4.00"
    And I see "Estimated total"
    And I see "£182.50"
    And I see "IQOS cleaning sticks"
    When I continue
    Then the only start date offered is "1 Jan 2021"
    When I continue
    And I enter full name "Anne-Marie O'Neil"
    And I enter phone "07700900123"
    And I enter address line 1 "1 Example Street"
    And I enter city "London"
    And I enter postcode "SW1A 1AA"
    And I continue
    And I enter card number "4242424242424242"
    And I enter expiry month "12"
    And I enter expiry year "2028"
    And I continue
    Then I am on the review page
    And I see "Amber"
    And I see "2 cartons"
    And I see "Yellow"
    And I see "1 carton"
    And I see "Classic Auburn"
    And I see "£182.50"
    When I accept the terms "cpd-gtc-2020-08"
    And I place the order
    Then I see "Order confirmed"
    And I see "£182.50"
    And the capture count is "0"
    When I follow "Go to your dashboard"
    Then I see "Amber"
    And I see "Yellow"
    And I see "Classic Auburn"
    And I see "IQOS cleaning sticks"
    And I see "£182.50"

  Scenario: Switching a type off removes its flavours from the draft
    When I open the items step with product types "HEETS, VEEV"
    And I set "Classic Auburn" cartons to "2"
    And I update the estimate
    Then the draft quantity of "Classic Auburn" is "2"
    When I open the type step
    And I deselect the product type "VEEV"
    And I continue
    And I continue
    Then I do not see "Classic Auburn"
    And the draft quantity of "Classic Auburn" is "0"

  Scenario: Turquoise can be selected and uses the HEETS prices
    When I open the items step with product types "HEETS"
    And I set "Amber" cartons to "0"
    And I set "Turquoise" cartons to "2"
    And I update the estimate
    Then I see "£100.00"
    And I see "−£5.00"
    And I see "£95.00"
    And I see "£99.00"
