# UI-03 — Form contract and accessible form fields
# Behavior source: features/subscriptions-vertical-slices.md (UI-03). Wireframes docs/wireframes/p-15.png, p-34.png, p-35.png, p-38.png.
# A refused form action returns FormResult { formError?, fieldErrors, values } with HTTP status 400.
# Each field in error has aria-invalid="true" and aria-describedby pointing at its error text.
# The error summary at the top of the form has role="alert". Typed values are refilled, except the card number.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Form contract and accessible form fields
  A customer who makes a mistake sees the error next to the field and keeps
  what they typed.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: A missing postcode is marked on the field and typed values are kept
    Given I have reached checkout details
    When I enter full name "Anne-Marie O'Neil"
    And I enter phone "07700900123"
    And I enter address line 1 "1 Example Street"
    And I enter city "London"
    And I continue
    Then the response status is "400"
    And I am on the checkout details page
    And the field "Postcode" is marked invalid
    And the field "Postcode" is described by "Enter your postcode."
    And the field "Full name" is "Anne-Marie O'Neil"
    And the field "Phone" is "07700900123"
    And the field "Full name" is not marked invalid

  Scenario: The error summary is announced
    Given I have reached checkout details
    When I submit checkout details with full name "" and phone "" and postcode ""
    Then an alert says "Enter your full name."
    And the field "Full name" is described by "Enter your full name."
    And the field "Phone" is described by "Enter your phone number."

  Scenario: A refused card number is not written back into the form
    Given I have entered valid delivery details
    When I enter card number "1234"
    And I enter expiry month "12"
    And I enter expiry year "2028"
    And I continue
    Then the response status is "400"
    And I am on the payment page
    And the field "Card number" is marked invalid
    And the field "Card number" is described by "Enter a card number we can store."
    And I do not see "1234"

  Scenario: A non-UK billing address is marked on the country field
    Given I have an active subscription
    When I open the change billing page
    And I enter address line 1 "22 Bill Street"
    And I enter city "Leeds"
    And I enter postcode "LS1 1AA"
    And I enter country "France"
    And I save the billing address
    Then the response status is "400"
    And the field "Country" is marked invalid
    And the field "Address line 1" is "22 Bill Street"

  Scenario: Choice groups have a visible legend
    When I open the type step
    Then the product types are grouped under a visible legend
    When I open the frequency step
    Then the frequencies are grouped under a visible legend
