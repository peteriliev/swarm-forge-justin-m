# CPD-21 — Help and the terms page
# Behavior source: features/subscriptions-vertical-slices.md (CPD-21). PDF p.29 (help questions) and p.40 (terms headings).
# The official FAQ and legal bodies are not in the PDF, so every answer and every terms paragraph is stand-in copy
# written against the rules of this catalog and marked as stand-in in the source.
# Pages: /help (three accordions, each question is a <details> element that works without JavaScript),
# /terms (15 headings from p.40 with one short paragraph each, version cpd-gtc-2020-08), /support (a page that says
# support is not connected). Dashboard link "Help". The terms checkbox on the review page and on the change-schedule
# page (CPD-12) gets a link "Read the terms and conditions" next to it, to /terms. The checkbox label is unchanged.
# The p.29 question "How often do I pay for my Consumables Premium Delivery?" reads "... for my subscription?" because
# the catalog says to call the product a subscription.
# The help page ends with the link "Cancel subscription" (to /cancel, only when cancel is offered), the link
# "Terms and conditions" and the link "Contact support".
# This file is the shop's Playwright source. It is not a SwarmForge Go feature.

Feature: Help and the terms page
  A customer checks a rule or the terms without leaving the subscription.

  Background:
    Given the subscription simulator is reset
    And I am fixture customer "cust-amber"

  Scenario: Help has the three sections and every question
    Given I have an active subscription
    When I open the dashboard
    And I follow "Help"
    Then I see "Managing my account"
    And I see "Delivery"
    And I see "Pricing and payment"
    And I see "How do I update my details?"
    And I see "Can I make changes to my service?"
    And I see "Is there a fixed commitment period?"
    And I see "How do I cancel my service?"
    And I see "How much does delivery cost?"
    And I see "Can I track my order?"
    And I see "Is it possible to skip or reschedule a delivery?"
    And I see "Why didn’t I receive my delivery?"
    And I see "Which payment methods can I use?"
    And I see "How often do I pay for my subscription?"
    And I see "Will my delivery price change?"
    And I see "How does the best price commitment work?"

  Scenario Outline: Each question expands to an answer that states the rule
    When I open the help page
    And I expand the help question "<question>"
    Then I see "<answer>"

    Examples:
      | question                                              | answer                                                                                                  |
      | How do I update my details?                           | Open My Details from your dashboard.                                                                    |
      | Can I make changes to my service?                     | Before the cut-off you can change flavours and quantities                                               |
      | Is there a fixed commitment period?                   | No. There is no fixed commitment period.                                                                |
      | How do I cancel my service?                           | If your next order is still scheduled, it is cancelled and your subscription ends at once.              |
      | How do I cancel my service?                           | If an order is already being processed or is on its way, it is still delivered                          |
      | How much does delivery cost?                          | Free. Delivery costs £0.00 on every order.                                                              |
      | Can I track my order?                                 | We do not provide a carrier tracking number.                                                            |
      | Is it possible to skip or reschedule a delivery?      | move your next delivery by up to 7 days                                                                 |
      | Why didn’t I receive my delivery?                     | the order is marked Undelivered, the amount charged is refunded                                         |
      | Which payment methods can I use?                      | Visa, Mastercard, American Express, PayPal and Direct Debit (Sofort).                                   |
      | How often do I pay for my subscription?               | Before each shipment, not when you sign up.                                                             |
      | How often do I pay for my subscription?               | the catalogue price in force at that time                                                               |
      | Will my delivery price change?                        | The price charged is the catalogue price when your order is processed.                                  |
      | How does the best price commitment work?              | Each carton has a best price commitment price that is lower than the standard price.                    |

  Scenario: The help page ends with Cancel, the terms and support
    Given I have an active subscription
    When I open the help page
    Then I see "Cancel subscription"
    And I see "Terms and conditions"
    And I see "Contact support"
    When I follow "Cancel subscription"
    Then I see "Are you sure you'd like to cancel?"
    And the stored status is "Active"

  Scenario: Support says it is not connected in this increment
    When I open the help page
    And I follow "Contact support"
    Then I see "Support is not connected in this increment."

  Scenario Outline: Cancel is not offered on the help page unless cancelling is possible
    Given I have an active subscription
    And the subscription status is "<status>"
    When I open the help page
    Then I do not see "Cancel subscription"
    And I see "Terms and conditions"

    Examples:
      | status   |
      | Inactive |
      | OnHold   |

  Scenario: A customer without a subscription can read the help but not cancel
    When I open the help page
    Then I see "How do I cancel my service?"
    And I do not see "Cancel subscription"

  Scenario: The terms page lists the 15 headings and the version
    When I open the terms page
    Then I see "cpd-gtc-2020-08"
    And the terms page lists these headings in order:
      | heading                                                    |
      | Introduction to Premium Delivery                           |
      | Application of Terms                                       |
      | Eligibility                                                |
      | Start of Premium Delivery / Premium Delivery Payments      |
      | Customising your Premium Delivery                          |
      | Changing your Premium Delivery Date                        |
      | Pausing your Premium Delivery                              |
      | Premium Delivery Pricing Commitment                        |
      | Bonuses and Rewards                                        |
      | Your Obligations                                           |
      | IQOS Club                                                  |
      | Termination of Premium Delivery                            |
      | Data Privacy                                               |
      | Warranty/Representation/Limitation of Liability            |
      | Miscellaneous                                              |
    And every terms heading is followed by a paragraph

  Scenario: The terms checkbox on the review page links to the terms
    Given I am on the review page with marketing left unchecked
    Then I see "Read the terms and conditions"
    When I follow "Read the terms and conditions"
    Then I see "cpd-gtc-2020-08"
    And the terms page lists these headings in order:
      | heading                          |
      | Introduction to Premium Delivery |

  Scenario: The terms checkbox on the change-schedule page links to the terms
    Given I have an active subscription
    When I open the change page
    And I continue
    Then I see "Read the terms and conditions"
    When I follow "Read the terms and conditions"
    Then I see "cpd-gtc-2020-08"
