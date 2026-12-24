import { londonCivilDate } from "./civil-date";
import {
  AMEX_LENGTH,
  AMEX_PREFIXES,
  BRAND_AMEX,
  BRAND_MASTERCARD,
  BRAND_VISA,
  DOUBLE_DIGIT,
  LAST4_LENGTH,
  LUHN_MODULUS,
  MASTERCARD_PREFIX_MAX,
  MASTERCARD_PREFIX_MIN,
  MAX_MONTH,
  MAX_SINGLE_DIGIT,
  MIN_MONTH,
  PAN_LENGTH,
  PREFIX_LENGTH,
  VISA_PREFIX,
  YEAR_LENGTH,
} from "./market";
import type { CardBrand, CardToken, CivilDate } from "./types";

export type CardInput = {
  pan: string;
  expiryMonth: string;
  expiryYear: string;
};

export type TokeniseResult = { ok: true; token: CardToken } | { ok: false };

/** Turns a card number into a brand token, or refuses a number we cannot store. */
export function tokeniseCard(input: CardInput, now: Date): TokeniseResult {
  const digits = panDigits(input.pan);
  const expiry = readExpiry(input, londonCivilDate(now));
  if (!digits || !luhnValid(digits) || !expiry) {
    return { ok: false };
  }
  const brand = brandOf(digits);
  if (!brand) {
    return { ok: false };
  }
  return { ok: true, token: toToken(brand, digits, expiry) };
}

function panDigits(raw: string): string | undefined {
  const digits = raw.replaceAll(" ", "");
  if (!isPanLength(digits.length) || !isDigits(digits)) {
    return undefined;
  }
  return digits;
}

function isPanLength(length: number): boolean {
  return length === PAN_LENGTH || length === AMEX_LENGTH;
}

function isDigits(value: string): boolean {
  return /^\d+$/.test(value);
}

function luhnValid(digits: string): boolean {
  return luhnSum(digits) % LUHN_MODULUS === 0;
}

function luhnSum(digits: string): number {
  let sum = 0;
  for (let index = 0; index < digits.length; index += 1) {
    sum += luhnDigit(digits, index);
  }
  return sum;
}

function luhnDigit(digits: string, index: number): number {
  const value = Number(digits[index]);
  const fromRight = digits.length - 1 - index;
  if (fromRight % 2 === 0) {
    return value;
  }
  return doubled(value);
}

function doubled(value: number): number {
  const next = value * DOUBLE_DIGIT;
  if (next > MAX_SINGLE_DIGIT) {
    return next - MAX_SINGLE_DIGIT;
  }
  return next;
}

function brandOf(digits: string): CardBrand | undefined {
  if (digits.startsWith(VISA_PREFIX) && digits.length === PAN_LENGTH) {
    return BRAND_VISA;
  }
  if (isMastercard(digits) && digits.length === PAN_LENGTH) {
    return BRAND_MASTERCARD;
  }
  if (isAmex(digits)) {
    return BRAND_AMEX;
  }
  return undefined;
}

function isMastercard(digits: string): boolean {
  const prefix = Number(digits.slice(0, PREFIX_LENGTH));
  return prefix >= MASTERCARD_PREFIX_MIN && prefix <= MASTERCARD_PREFIX_MAX;
}

function isAmex(digits: string): boolean {
  return digits.length === AMEX_LENGTH && AMEX_PREFIXES.some((prefix) => digits.startsWith(prefix));
}

type Expiry = { month: number; year: number };

function readExpiry(input: CardInput, today: CivilDate): Expiry | undefined {
  const month = monthNumber(input.expiryMonth);
  const year = yearNumber(input.expiryYear);
  if (month === undefined || year === undefined || isExpired(month, year, today)) {
    return undefined;
  }
  return { month, year };
}

function monthNumber(value: string): number | undefined {
  if (!isDigits(value)) {
    return undefined;
  }
  const month = Number(value);
  if (month < MIN_MONTH || month > MAX_MONTH) {
    return undefined;
  }
  return month;
}

function yearNumber(value: string): number | undefined {
  if (value.length !== YEAR_LENGTH || !isDigits(value)) {
    return undefined;
  }
  return Number(value);
}

function isExpired(month: number, year: number, today: CivilDate): boolean {
  if (year < today.year) {
    return true;
  }
  return year === today.year && month < today.month;
}

function toToken(brand: CardBrand, digits: string, expiry: Expiry): CardToken {
  return {
    brand,
    last4: digits.slice(digits.length - LAST4_LENGTH),
    expiryMonth: expiry.month,
    expiryYear: expiry.year,
  };
}
