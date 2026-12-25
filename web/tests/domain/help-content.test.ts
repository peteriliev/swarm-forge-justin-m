import { describe, expect, it } from "vitest";
import { HELP_SECTIONS } from "../../app/help-content";
import { TERMS_SECTIONS } from "../../app/terms-content";

const REQUIRED_ANSWERS: [string, string][] = [
  ["How do I update my details?", "Open My Details from your dashboard."],
  ["Can I make changes to my service?", "Before the cut-off you can change flavours and quantities"],
  ["Is there a fixed commitment period?", "No. There is no fixed commitment period."],
  ["How do I cancel my service?", "If your next order is still scheduled, it is cancelled and your subscription ends at once."],
  ["How do I cancel my service?", "If an order is already being processed or is on its way, it is still delivered"],
  ["How much does delivery cost?", "Free. Delivery costs £0.00 on every order."],
  ["Can I track my order?", "We do not provide a carrier tracking number."],
  ["Is it possible to skip or reschedule a delivery?", "move your next delivery by up to 7 days"],
  ["Why didn’t I receive my delivery?", "the order is marked Undelivered, the amount charged is refunded"],
  ["Which payment methods can I use?", "Visa, Mastercard, American Express, PayPal and Direct Debit (Sofort)."],
  ["How often do I pay for my subscription?", "Before each shipment, not when you sign up."],
  ["How often do I pay for my subscription?", "the catalogue price in force at that time"],
  ["Will my delivery price change?", "The price charged is the catalogue price when your order is processed."],
  ["How does the best price commitment work?", "Each carton has a best price commitment price that is lower than the standard price."],
];

function answerOf(question: string): string {
  const found = HELP_SECTIONS.flatMap((section) => section.questions).find((item) => item.question === question);
  return (found?.answer ?? []).join(" ");
}

describe("help content", () => {
  it("has three sections of four questions in the p.29 order", () => {
    expect(HELP_SECTIONS.map((section) => section.heading)).toEqual([
      "Managing my account",
      "Delivery",
      "Pricing and payment",
    ]);
    expect(HELP_SECTIONS.map((section) => section.questions.length)).toEqual([4, 4, 4]);
  });

  it.each(REQUIRED_ANSWERS)("%s contains %s", (question, phrase) => {
    expect(answerOf(question)).toContain(phrase);
  });

  it("gives every question a non-empty answer", () => {
    for (const section of HELP_SECTIONS) {
      for (const item of section.questions) {
        expect(item.answer.length).toBeGreaterThan(0);
        expect(item.answer.every((paragraph) => paragraph.trim() !== "")).toBe(true);
      }
    }
  });
});

describe("terms content", () => {
  it("has the 15 headings of p.40 in order, each with a paragraph", () => {
    expect(TERMS_SECTIONS.map((section) => section.heading)).toEqual([
      "Introduction to Premium Delivery",
      "Application of Terms",
      "Eligibility",
      "Start of Premium Delivery / Premium Delivery Payments",
      "Customising your Premium Delivery",
      "Changing your Premium Delivery Date",
      "Pausing your Premium Delivery",
      "Premium Delivery Pricing Commitment",
      "Bonuses and Rewards",
      "Your Obligations",
      "IQOS Club",
      "Termination of Premium Delivery",
      "Data Privacy",
      "Warranty/Representation/Limitation of Liability",
      "Miscellaneous",
    ]);
    expect(TERMS_SECTIONS.every((section) => section.paragraph.trim() !== "")).toBe(true);
  });
});
