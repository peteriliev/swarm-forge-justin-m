import { estimateFromUnitPrices } from "./estimate";
import { FLAVOURS, flavourBySku, flavoursOfTypes } from "./flavours";
import {
  AMBER_SKU,
  BIWEEKLY_CARTONS,
  ERROR_BIWEEKLY,
  ERROR_EMPTY_TYPE,
  ERROR_LIMITS,
  ERROR_NO_TYPE,
  MAX_CARTONS,
  MIN_CARTONS,
  FREQUENCY_BIWEEKLY,
  PRODUCT_HEETS,
  PRODUCT_VEEV,
  STICKS_PENCE,
  STICKS_QUANTITY,
  STICKS_SKU,
} from "./market";
import type { Estimate, Frequency, OrderLine, UnitPrice } from "./types";

/** Paid cartons per flavour sku. */
export type Quantities = Record<string, number>;

/** The product types, in display order. */
export const PRODUCT_TYPES: readonly string[] = [PRODUCT_HEETS, PRODUCT_VEEV];
const DEFAULT_AMBER_CARTONS = 2;
const WHOLE_NUMBER = /^\d+$/;

/** Amber x2, the entry default. */
export function defaultQuantities(): Quantities {
  return { [AMBER_SKU]: DEFAULT_AMBER_CARTONS };
}

/** Counts paid cartons. Cleaning sticks are not in the map. */
export function totalCartons(quantities: Quantities): number {
  return Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0);
}

/** Keeps the known types from a posted list, in display order. */
export function normalizeTypes(posted: readonly string[]): string[] {
  return PRODUCT_TYPES.filter((type) => posted.includes(type));
}

/** Requires at least one known product type. */
export function validateTypes(types: readonly string[]): string | undefined {
  if (types.some((type) => PRODUCT_TYPES.includes(type))) {
    return undefined;
  }
  return ERROR_NO_TYPE;
}

/** Checks a carton for every selected type, then the order total for the cadence. */
export function validateMix(
  types: readonly string[],
  quantities: Quantities,
  frequency: Frequency,
): string | undefined {
  if (types.some((type) => !hasCartons(type, quantities))) {
    return ERROR_EMPTY_TYPE;
  }
  return validateTotal(frequency, quantities);
}

/** Checks the paid-carton total: 2 to 5 monthly, exactly 2 every 2 weeks. */
export function validateTotal(frequency: Frequency, quantities: Quantities): string | undefined {
  const total = totalCartons(quantities);
  if (frequency === FREQUENCY_BIWEEKLY) {
    return biweeklyError(total);
  }
  if (total < MIN_CARTONS || total > MAX_CARTONS) {
    return ERROR_LIMITS;
  }
  return undefined;
}

/** The running count shown on the items step. */
export function countText(total: number, frequency: Frequency): string {
  if (frequency === FREQUENCY_BIWEEKLY) {
    return `${total} / ${BIWEEKLY_CARTONS} cartons`;
  }
  return `${total} / ${MAX_CARTONS} cartons max`;
}

/** Keeps only the flavours of the selected types. */
export function pruneQuantities(types: readonly string[], quantities: Quantities): Quantities {
  const skus = flavoursOfTypes(types).map((flavour) => flavour.sku);
  return Object.fromEntries(Object.entries(quantities).filter(([sku]) => skus.includes(sku)));
}

/** Reads a whole non-negative number. Anything else is zero. */
export function parseQuantity(text: string): number {
  if (!WHOLE_NUMBER.test(text)) {
    return 0;
  }
  return Number(text);
}

/** Words a carton count, singular for one. */
export function cartonsText(count: number): string {
  if (count === 1) {
    return "1 carton";
  }
  return `${count} cartons`;
}

/** Looks up the unit price of a flavour sku. */
export type PriceLookup = (sku: string) => UnitPrice;

/** Prices the whole mix as one bundle at its summed RSP and commitment. */
export function mixEstimate(quantities: Quantities, price: PriceLookup): Estimate {
  const bundle = { rspPence: 0, commitmentPence: 0 };
  for (const [sku, quantity] of Object.entries(quantities)) {
    addCartons(bundle, flavourBySku(sku) && price(sku), quantity);
  }
  return estimateFromUnitPrices(bundle, 1);
}

/** The ordered flavour lines followed by one cleaning sticks line. */
export function mixLines(quantities: Quantities, price: PriceLookup): OrderLine[] {
  const lines: OrderLine[] = [];
  for (const flavour of FLAVOURS) {
    pushLine(lines, flavour.sku, quantities[flavour.sku], price(flavour.sku).commitmentPence);
  }
  lines.push({ sku: STICKS_SKU, quantity: STICKS_QUANTITY, unitPence: STICKS_PENCE });
  return lines;
}

function hasCartons(type: string, quantities: Quantities): boolean {
  return flavoursOfTypes([type]).some((flavour) => Boolean(quantities[flavour.sku]));
}

function addCartons(bundle: UnitPrice, unit: UnitPrice | undefined, quantity: number): void {
  if (unit) {
    bundle.rspPence += unit.rspPence * quantity;
    bundle.commitmentPence += unit.commitmentPence * quantity;
  }
}

function pushLine(
  lines: OrderLine[],
  sku: string,
  quantity: number | undefined,
  unitPence: number,
): void {
  if (quantity) {
    lines.push({ sku, quantity, unitPence });
  }
}

function biweeklyError(total: number): string | undefined {
  if (total === BIWEEKLY_CARTONS) {
    return undefined;
  }
  return ERROR_BIWEEKLY;
}
