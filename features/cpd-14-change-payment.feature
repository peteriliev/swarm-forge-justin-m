# CPD-14 — Replace the payment token and billing address
# Behavior source: features/subscriptions-vertical-slices.md (CPD-14). Copy from PDF p.15, p.28, p.36, p.37.
# The subscription is created at the reset clock, 2020-12-01T00:00:00.000Z: monthly, Amber x2, first window
# 1 Jan 2021 through 4 Jan 2021, cut-off 25 Dec 2020 at 00:00 (Europe/London).
# The fixture payment method is a Visa ending 4242 that expires 12/2028. The fixture billing address is
# "1 Example Street, London" (the delivery details entered at checkout).
# Flow: dashboard link "My Details" -> /details shows "Payment method" and "Billing address" with links
#   "Change payment method" and "Change billing address".
#   /details/payment: radios "Card", "PayPal", "Direct Debit (Sofort)"; card fields "Card number",
#   "Expiry month", "Expiry year"; buttons "Save payment method" and "Remove payment method".
#   /details/billing: fields "Address line 1", "Address line 2 (optional)", "City", "Postcode", "Country";
#   button "Save billing address". There is no postcode lookup and no "Find address" button.
#   Both end on /details/confirmation with the sentence "You have successfully changed your payment details."
# The observe seam shows "line1, city" for addresses and "<brand> <last4>" for cards, "PayPal" or
# "Direct Debit (Sofort)" otherwise, "None" when no token is stored. It never shows the postcode or a card number.
# Saving never captures. A Scheduled open order takes the new token and billing address. A Processing or
# Dispatched order keeps its copy. The next order and the next capture use the new token.
# The card-expiry warning shows on the dashboard of an Active subscription from 30 days before the last day of
# the expiry month (Europe/London), inclusive. PayPal and Direct Debit never warn.
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Replace the payment method and billing address
  A customer stores a different way to pay and a UK billing address. The next charge uses them.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: My Details shows the payment method and billing address with Change links
    Given I have an active subscription
    When I open the dashboard
    And I follow "My Details"
    Then I see "Visa ending 4242, expires 12/2028"
    And I see "Billing address"
    And I see "1 Example Street"
    When I follow "Change payment method"
    Then I see "Card"
    And I see "PayPal"
    And I see "Direct Debit (Sofort)"
    And I do not see "Promo code"

  Scenario: A new card before the cut-off replaces the token and is captured later
    Given I have an active subscription
    When I open the change payment page
    And I choose the payment method "Card"
    And I enter card number "5555555555554444"
    And I enter expiry month "12"
    And I enter expiry year "2030"
    And I save the payment method
    Then I see "You have successfully changed your payment details."
    And I see "Mastercard ending 4444, expires 12/2030"
    And the profile payment method is "Mastercard 4444"
    And the open order payment method is "Mastercard 4444"
    And the outbox includes "payment_changed"
    And the capture count is "0"
    When the clock is "2020-12-25T00:01:00.000Z"
    And I open the dashboard
    Then the capture count is "1"
    And the last captured payment method is "Mastercard 4444"

  Scenario Outline: Each card brand can be stored and is shown
    Given I have an active subscription
    When I open the change payment page
    And I choose the payment method "Card"
    And I enter card number "<number>"
    And I enter expiry month "<month>"
    And I enter expiry year "<year>"
    And I save the payment method
    Then I see "You have successfully changed your payment details."
    And I see "<shown>"
    And the profile payment method is "<observed>"
    And the capture count is "0"

    Examples:
      | number           | month | year | shown                                         | observed              |
      | 4111111111111111 | 11    | 2029 | Visa ending 1111, expires 11/2029             | Visa 1111             |
      | 378282246310005  | 10    | 2030 | American Express ending 0005, expires 10/2030 | American Express 0005 |

  Scenario Outline: PayPal and Direct Debit are stored without card fields
    Given I have an active subscription
    When I open the change payment page
    And I choose the payment method "<method>"
    And I save the payment method
    Then I see "You have successfully changed your payment details."
    And I see "<method>"
    And I do not see "expires"
    And the profile payment method is "<method>"
    And the open order payment method is "<method>"
    And the capture count is "0"

    Examples:
      | method                |
      | PayPal                |
      | Direct Debit (Sofort) |

  Scenario: A card we cannot store is refused and nothing changes
    Given I have an active subscription
    When I open the change payment page
    And I choose the payment method "Card"
    And I enter card number "1234"
    And I enter expiry month "12"
    And I enter expiry year "2030"
    And I save the payment method
    Then I see "Enter a card number we can store."
    And the profile payment method is "Visa 4242"
    And the outbox does not include "payment_changed"

  Scenario: The last payment method cannot be removed while the subscription is Active
    Given I have an active subscription
    When I open the change payment page
    And I remove the payment method
    Then I see "You need a payment method while your subscription is active."
    And the profile payment method is "Visa 4242"
    And the outbox does not include "payment_changed"

  Scenario: The payment method can be removed once the subscription is Inactive
    Given I have an active subscription
    And the subscription status is "Inactive"
    When I open the change payment page
    And I remove the payment method
    Then I see "You have successfully changed your payment details."
    And I see "No payment method stored"
    And the profile payment method is "None"
    And the outbox includes "payment_changed"

  Scenario: A change after the cut-off keeps the captured token and the next order uses the new one
    Given I have an active subscription
    And the clock is "2020-12-25T00:01:00.000Z"
    When I open the dashboard
    Then the capture count is "1"
    And the last captured payment method is "Visa 4242"
    When I open the change payment page
    And I choose the payment method "Card"
    And I enter card number "5555555555554444"
    And I enter expiry month "12"
    And I enter expiry year "2030"
    And I save the payment method
    Then I see "You have successfully changed your payment details."
    And the profile payment method is "Mastercard 4444"
    And the open order payment method is "Visa 4242"
    And the capture count is "1"
    When I follow "Go to your dashboard"
    And the delivery event "dispatch" is sent
    And the delivery event "delivered" is sent
    And I reload the dashboard
    Then I see "Order status: Scheduled"
    And the open order payment method is "Mastercard 4444"
    When the clock is "2021-01-25T00:01:00.000Z"
    And I open the dashboard
    Then the capture count is "2"
    And the last captured payment method is "Mastercard 4444"

  Scenario: A new billing address is stored without a postcode lookup
    Given I have an active subscription
    When I open the change billing page
    Then I do not see "Find address"
    And the field "Country" is "United Kingdom"
    When I enter address line 1 "22 Bill Street"
    And I enter city "Leeds"
    And I enter postcode "LS1 4AP"
    And I save the billing address
    Then I see "You have successfully changed your payment details."
    And I see "22 Bill Street"
    And I see "LS1 4AP"
    And the profile billing address is "22 Bill Street, Leeds"
    And the open order billing address is "22 Bill Street, Leeds"
    And the outbox includes "payment_changed"
    And the capture count is "0"

  Scenario Outline: An incomplete or foreign billing address is rejected and nothing is saved
    Given I have an active subscription
    When I open the change billing page
    And I enter address line 1 "<line1>"
    And I enter postcode "<postcode>"
    And I enter country "<country>"
    And I save the billing address
    Then I see "<error>"
    And the profile billing address is "1 Example Street, London"
    And the outbox does not include "payment_changed"

    Examples:
      | line1          | postcode | country        | error                                  |
      | 22 Bill Street |          | United Kingdom | Enter your postcode.                   |
      |                | LS1 4AP  | United Kingdom | Enter the first line of your address.  |
      | 22 Bill Street | LS1 4AP  | France         | We deliver to the United Kingdom only. |

  Scenario Outline: The card-expiry warning starts 30 days before the expiry month ends
    Given I have an active subscription
    When I open the change payment page
    And I choose the payment method "Card"
    And I enter card number "4111111111111111"
    And I enter expiry month "01"
    And I enter expiry year "2021"
    And I save the payment method
    And the clock is "<clock>"
    And I open the dashboard
    Then <visibility>

    Examples:
      | clock                    | visibility                                                                                         |
      | 2020-12-31T00:00:00.000Z | I do not see "Your payment card is due to expire soon. Please update your payment details."        |
      | 2021-01-01T00:00:00.000Z | I see "Your payment card is due to expire soon. Please update your payment details."               |

  Scenario: A card with a later expiry clears the warning and PayPal never warns
    Given I have an active subscription
    When I open the change payment page
    And I choose the payment method "Card"
    And I enter card number "4111111111111111"
    And I enter expiry month "12"
    And I enter expiry year "2020"
    And I save the payment method
    And I open the dashboard
    Then I see "Your payment card is due to expire soon. Please update your payment details."
    When I open the change payment page
    And I choose the payment method "Card"
    And I enter card number "4111111111111111"
    And I enter expiry month "12"
    And I enter expiry year "2030"
    And I save the payment method
    And I open the dashboard
    Then I do not see "Your payment card is due to expire soon. Please update your payment details."
    When I open the change payment page
    And I choose the payment method "PayPal"
    And I save the payment method
    And I open the dashboard
    Then I do not see "Your payment card is due to expire soon. Please update your payment details."

  Scenario: A customer without a subscription has no payment details to change
    When I open the change payment page
    Then I see "You do not have a subscription yet."
    And I do not see "Save payment method"
