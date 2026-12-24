import type { Address } from "./types";

/** True when every address field is equal. */
export function sameAddress(left: Address, right: Address): boolean {
  return (
    left.line1 === right.line1 &&
    left.line2 === right.line2 &&
    left.city === right.city &&
    left.postcode === right.postcode
  );
}

/** Line 1, line 2 when set, and city. The postcode is left out. */
export function shipToSummary(address: Address): string {
  return [address.line1, address.line2, address.city].filter((part) => part !== "").join(", ");
}
