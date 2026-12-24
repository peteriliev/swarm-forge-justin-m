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
