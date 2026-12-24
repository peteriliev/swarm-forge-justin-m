import { FREQUENCY_BIWEEKLY, FREQUENCY_MONTHLY } from "./market";
import type { Frequency } from "./types";

const FREQUENCIES: readonly Frequency[] = [FREQUENCY_MONTHLY, FREQUENCY_BIWEEKLY];

/** Returns a known cadence, or undefined when the text is not one. */
export function parseFrequency(value: string): Frequency | undefined {
  return FREQUENCIES.find((frequency) => frequency === value);
}
