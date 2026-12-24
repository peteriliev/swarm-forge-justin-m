# CPD-01 — Subscribe and see the next delivery
# Behavior source: features/subscriptions-vertical-slices.md (CPD-01).
# After the simulator reset, the clock is 2020-12-01T00:00:00.000Z
# (00:00 Europe/London). The only offered start is 1 Jan 2021.
# CPD-03 supersedes the CPD-01 lines that hid VEEV, Yellow, and Turquoise. Defaults stay HEETS and Amber x2.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Subscribe and see the next delivery
  An eligible fixture customer sets up one monthly HEETS delivery and sees
  that delivery on the dashboard. The shop shows an estimate. It does not
  charge the card.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: A fixture customer subscribes without a login screen
    When I open the landing page
    Then the page title says "Subscription"
    And the page does not contain "Consumables Premium Delivery"
    And I do not see a login screen
    And I see "These products are not risk-free and are addictive. For adult use only."
    And I see "Set up your order once and receive it on a regular cadence."
    When I follow "Set up your subscription"
    Then I see "HEETS"
    When I continue
    Then I see "Once a month"
    And I do not see "Every 2 weeks"
    When I continue
    Then I see "Amber"
    And I see "2 cartons"
    When I continue
    Then the only start date offered is "1 Jan 2021"
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I see "Later deliveries use the same dates."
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
    Then I see "Anne-Marie O'Neil"
    And I see "Visa"
    And I see "4242"
    And I do not see "4242424242424242"
    And I see "Once a month"
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I see "Amber"
    And I see "2 cartons"
    And I see "IQOS cleaning sticks"
    And I see "1"
    And I see "Free"
    And I see "Standard price"
    And I see "£100.00"
    And I see "Best-price commitment"
    And I see "−£5.00"
    And I see "Subtotal"
    And I see "£95.00"
    And I see "Tax"
    And I see "£4.00"
    And I see "Shipping"
    And I see "Estimated total"
    And I see "£99.00"
    And I see "This estimate uses today's catalogue. Your saved token is charged before each shipment at the price then in force."
    And I do not see "processed immediately"
    When I opt in to marketing
    And I accept the terms "cpd-gtc-2020-08"
    And I place the order
    Then I see "Order confirmed"
    And I see "Your subscription is confirmed."
    And I see "SUB-00000001"
    And I see "£99.00"
    And the capture count is "0"
    And the outbox includes "subscription_confirmed"
    And the stored terms version is "cpd-gtc-2020-08"
    And the stored marketing opt-in is "yes"
    And the stored status is "Active"
    And the observe page does not show the name, the phone, the postcode, or the card number
    When I follow "Go to your dashboard"
    Then I see "Your subscription"
    And I see "Active"
    And I see "SUB-00000001"
    And I see "Once a month"
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I see "25 Dec 2020 at 00:00"
    And I see "Amber"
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
    And I see "Estimated total"
    And I see "£99.00"
    And I see "These products are not risk-free and are addictive. For adult use only."
    And I do not see an edit control
    And I do not see a skip control
    And I do not see a reschedule control
    And I do not see "4242424242424242"
    When I reload the dashboard
    Then I see "SUB-00000001"
    And I see "1 Jan 2021 through 4 Jan 2021"
    And I see "£99.00"
    And the capture count is "0"

  Scenario: The only start date is the next 1st still at least 7 days away
    Given the clock is "2020-12-26T12:00:00.000Z"
    When I open the start-date step
    Then the only start date offered is "1 Feb 2021"
    And I see "1 Feb 2021 through 4 Feb 2021"

  Scenario: Missing name, phone, or postcode blocks checkout
    Given I have reached checkout details
    When I submit checkout details with full name "" and phone "" and postcode ""
    Then I am on the checkout details page
    And I see "Enter your full name."
    And I see "Enter your phone number."
    And I see "Enter your postcode."
    And the stored status is "none"

  Scenario: A card number that cannot be stored stays on payment
    Given I have entered valid delivery details
    When I enter card number "1234"
    And I enter expiry month "12"
    And I enter expiry year "2028"
    And I continue
    Then I am on the payment page
    And I see "Enter a card number we can store."
    And I do not see "1234"
    And the stored status is "none"
    And the capture count is "0"

  Scenario: Place order requires the terms and stores the marketing choice
    Given I am on the review page with marketing left unchecked
    When I place the order
    Then I am on the review page
    And I see "Accept the terms to place the order."
    And the stored status is "none"
    When I accept the terms "cpd-gtc-2020-08"
    And I place the order
    Then I see "Order confirmed"
    And the stored terms version is "cpd-gtc-2020-08"
    And the stored marketing opt-in is "no"
    And the capture count is "0"
    And the outbox includes "subscription_confirmed"

  Scenario: A browser favicon request is a file
    When I request "/favicon.ico"
    Then the response is an icon

  Scenario: Continuing without a fixture customer is not a failure
    Given I have no fixture customer
    When I open the landing page
    Then I see "Choose a fixture customer."
    When I follow "Set up your subscription"
    And I continue
    Then I see "Choose a fixture customer."
    And I do not see "Something went wrong."
    When I enter customer id "cust-human"
    And I use this customer
    And I follow "Set up your subscription"
    And I continue
    Then I see "Once a month"

  Scenario: The dashboard before a subscription is not a failure
    When I open the dashboard
    Then I see "You do not have a subscription yet."
    And I do not see "Something went wrong."

  Scenario: Opening review before delivery details is not a failure
    When I open the review page
    Then I see "Later deliveries use the same dates."
    And I do not see "Something went wrong."
