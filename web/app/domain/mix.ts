import { estimateFromUnitPrices } from "./estimate";
import { FLAVOURS, flavourBySku, flavoursOfTypes, type Flavour } from "./flavours";
import {
  AMBER_SKU,
  ERROR_EMPTY_TYPE,
  ERROR_LIMITS,
  ERROR_NO_TYPE,
  MAX_CARTONS,
  MIN_CARTONS,
  PRODUCT_HEETS,
  PRODUCT_VEEV,
  STICKS_PENCE,
  STICKS_QUANTITY,
  STICKS_SKU,
} from "./market";
import type { Estimate, OrderLine, UnitPrice } from "./types";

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

/** Checks a carton for every selected type, then the order limits. */
export function validateMix(types: readonly string[], quantities: Quantities): string | undefined {
  if (types.some((type) => !hasCartons(type, quantities))) {
    return ERROR_EMPTY_TYPE;
  }
  const total = totalCartons(quantities);
  if (total < MIN_CARTONS || total > MAX_CARTONS) {
    return ERROR_LIMITS;
  }
  return undefined;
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

/** Prices the whole mix as one bundle at its summed RSP and commitment. */
export function mixEstimate(quantities: Quantities): Estimate {
  const bundle = { rspPence: 0, commitmentPence: 0 };
  for (const [sku, quantity] of Object.entries(quantities)) {
    addCartons(bundle, flavourBySku(sku), quantity);
  }
  return estimateFromUnitPrices(bundle, 1);
}

/** The ordered flavour lines followed by one cleaning sticks line. */
export function mixLines(quantities: Quantities): OrderLine[] {
  const lines: OrderLine[] = [];
  for (const flavour of FLAVOURS) {
    pushLine(lines, flavour.sku, quantities[flavour.sku], flavour.commitmentPence);
  }
  lines.push({ sku: STICKS_SKU, quantity: STICKS_QUANTITY, unitPence: STICKS_PENCE });
  return lines;
}

function hasCartons(type: string, quantities: Quantities): boolean {
  return flavoursOfTypes([type]).some((flavour) => Boolean(quantities[flavour.sku]));
}

function addCartons(
  bundle: UnitPrice,
  flavour: Flavour | undefined,
  quantity: number,
): void {
  if (flavour) {
    bundle.rspPence += flavour.rspPence * quantity;
    bundle.commitmentPence += flavour.commitmentPence * quantity;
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
