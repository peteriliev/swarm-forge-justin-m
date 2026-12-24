import { REFERENCE_WIDTH } from "./market";

/** Formats a sequence as a fixed-width reference such as SUB-00000001. */
export function formatReference(prefix: string, sequence: number): string {
  return `${prefix}${String(sequence).padStart(REFERENCE_WIDTH, "0")}`;
}
