import {
  AMBER_CARTONS,
  AMBER_COMMITMENT_PENCE,
  AMBER_RSP_PENCE,
  AMBER_SKU,
  SHIPPING_PENCE,
  STICKS_PENCE,
  STICKS_QUANTITY,
  STICKS_SKU,
  TAX_PENCE,
} from "./market";
import type { Estimate, OrderLine, UnitPrice } from "./types";

/** Returns the Amber ×2 estimate for the screenshot market. */
export function amberEstimate(): Estimate {
  return estimateFromUnitPrices(amberUnitPrice(), AMBER_CARTONS);
}

/** Prices cartons at the catalogue RSP and commitment, plus flat tax and shipping. */
export function estimateFromUnitPrices(unit: UnitPrice, cartons: number): Estimate {
  const standardPence = unit.rspPence * cartons;
  const subtotalPence = unit.commitmentPence * cartons;
  return {
    standardPence,
    commitmentPence: standardPence - subtotalPence,
    subtotalPence,
    taxPence: TAX_PENCE,
    shippingPence: SHIPPING_PENCE,
    totalPence: subtotalPence + TAX_PENCE + SHIPPING_PENCE,
  };
}

/** Returns the standing Amber and cleaning-sticks lines for a unit price. */
export function linesFor(unit: UnitPrice): OrderLine[] {
  return [
    { sku: AMBER_SKU, quantity: AMBER_CARTONS, unitPence: unit.commitmentPence },
    { sku: STICKS_SKU, quantity: STICKS_QUANTITY, unitPence: STICKS_PENCE },
  ];
}

/** Returns the screenshot-market Amber unit price. */
export function amberUnitPrice(): UnitPrice {
  return { rspPence: AMBER_RSP_PENCE, commitmentPence: AMBER_COMMITMENT_PENCE };
}
