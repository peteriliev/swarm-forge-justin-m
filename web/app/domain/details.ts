import {
  ERROR_ADDRESS_LINE_1,
  ERROR_CITY,
  ERROR_FULL_NAME,
  ERROR_PHONE,
  ERROR_POSTCODE,
} from "./market";
import type { DetailsErrors, DetailsInput } from "./types";

/** Returns field errors for a delivery form, or nothing when the form can be stored. */
export function validateDetails(input: DetailsInput): DetailsErrors | undefined {
  const errors = fieldErrors(input);
  if (hasError(errors)) {
    return errors;
  }
  return undefined;
}

/** Returns the first delivery error, if any. */
export function firstDetailsError(input: DetailsInput): string | undefined {
  const errors = validateDetails(input);
  if (!errors) {
    return undefined;
  }
  return errors.fullName || errors.phone || errors.addressLine1 || errors.city || errors.postcode;
}

function fieldErrors(input: DetailsInput): DetailsErrors {
  return {
    fullName: blankMessage(input.fullName, ERROR_FULL_NAME),
    phone: blankMessage(input.phone, ERROR_PHONE),
    addressLine1: blankMessage(input.addressLine1, ERROR_ADDRESS_LINE_1),
    city: blankMessage(input.city, ERROR_CITY),
    postcode: blankMessage(input.postcode, ERROR_POSTCODE),
  };
}

function blankMessage(value: string, message: string): string {
  if (value.trim() === "") {
    return message;
  }
  return "";
}

function hasError(errors: DetailsErrors): boolean {
  return Object.values(errors).some((message) => message !== "");
}
