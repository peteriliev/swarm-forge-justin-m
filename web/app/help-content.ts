// Stand-in copy. The official FAQ is not in the source PDF, so every answer below was written for this
// catalog against the rules the shop implements. Only the questions come from the PDF (p.29).

export type HelpQuestion = { question: string; answer: string[] };
export type HelpSection = { heading: string; questions: HelpQuestion[] };

export const HELP_SECTIONS: HelpSection[] = [
  {
    heading: "Managing my account",
    questions: [
      {
        question: "How do I update my details?",
        answer: [
          "Open My Details from your dashboard. There you can change your delivery address, phone number, payment method and billing address.",
        ],
      },
      {
        question: "Can I make changes to my service?",
        answer: [
          "Before the cut-off you can change flavours and quantities with Edit order, and the frequency and dates with Edit frequency and dates. You can also reschedule, skip, pause or cancel.",
          "After the cut-off a change applies to the following delivery.",
        ],
      },
      {
        question: "Is there a fixed commitment period?",
        answer: ["No. There is no fixed commitment period. You can cancel at any time without a fee."],
      },
      {
        question: "How do I cancel my service?",
        answer: [
          "If your next order is still scheduled, it is cancelled and your subscription ends at once.",
          "If an order is already being processed or is on its way, it is still delivered and your subscription ends after that delivery. Nothing is refunded for an order that has already been charged.",
        ],
      },
    ],
  },
  {
    heading: "Delivery",
    questions: [
      {
        question: "How much does delivery cost?",
        answer: ["Free. Delivery costs £0.00 on every order."],
      },
      {
        question: "Can I track my order?",
        answer: [
          "Your dashboard and order history show the status of each order: Scheduled, Processing, Dispatched, Delivered, Cancelled or Undelivered. We do not provide a carrier tracking number.",
        ],
      },
      {
        question: "Is it possible to skip or reschedule a delivery?",
        answer: [
          "Before the cut-off you can move your next delivery by up to 7 days, earlier or later. You can also skip 1 or 2 months (every month) or 2, 4, 6 or 8 weeks (every 2 weeks). There are at most 90 days between deliveries.",
        ],
      },
      {
        question: "Why didn’t I receive my delivery?",
        answer: [
          "If a delivery cannot be completed, the order is marked Undelivered, the amount charged is refunded and your subscription is put on hold. Update your details in My Details and choose Reactivate.",
          "A hold that lasts 90 days ends as Inactive.",
        ],
      },
    ],
  },
  {
    heading: "Pricing and payment",
    questions: [
      {
        question: "Which payment methods can I use?",
        answer: ["Visa, Mastercard, American Express, PayPal and Direct Debit (Sofort)."],
      },
      {
        question: "How often do I pay for my subscription?",
        answer: [
          "Before each shipment, not when you sign up. The amount charged is the catalogue price in force at that time.",
        ],
      },
      {
        question: "Will my delivery price change?",
        answer: [
          "The price charged is the catalogue price when your order is processed. Your dashboard shows an estimate until then.",
        ],
      },
      {
        question: "How does the best price commitment work?",
        answer: [
          "Each carton has a best price commitment price that is lower than the standard price. Your order shows the difference as Best-price commitment.",
        ],
      },
    ],
  },
];
