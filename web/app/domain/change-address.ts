import { validateDetails } from "./details";
import {
  COUNTRY_UK,
  ERROR_POSTCODE,
  ERROR_POSTCODE_MISS,
  ERROR_UK_ONLY,
  EVENT_ADDRESS_CHANGED,
  STATUS_SCHEDULED,
} from "./market";
import type { DeliveryStore, OutboxPort, PostcodeDirectory, ProfilePort } from "./ports";
import type { Address, CustomerProfile, DeliveryOrder, DetailsErrors } from "./types";

export type AddressInput = Address & { country: string; phone: string };

export type AddressDeps = {
  profiles: Pick<ProfilePort, "save">;
  deliveries: DeliveryStore;
  outbox: Pick<OutboxPort, "append">;
};

export type AddressResult = { ok: true } | { ok: false; error: string };

export type LookupResult = { ok: true; address: Address } | { ok: false; error: string };

/** Replaces the profile ship-to and phone. A Scheduled open order follows; a locked one does not. */
export function changeAddress(
  profile: CustomerProfile,
  open: DeliveryOrder | undefined,
  input: AddressInput,
  deps: AddressDeps,
): AddressResult {
  const error = inputError(profile, input);
  if (error) {
    return { ok: false, error };
  }
  const shipTo = addressOf(input);
  deps.profiles.save({ ...profile, shipTo, phone: input.phone });
  if (open?.status === STATUS_SCHEDULED) {
    deps.deliveries.save({ ...open, shipTo, phone: input.phone });
  }
  deps.outbox.append(EVENT_ADDRESS_CHANGED);
  return { ok: true };
}

/** Finds an address by postcode. Case and spacing are ignored. */
export function lookupAddress(directory: PostcodeDirectory, postcode: string): LookupResult {
  const key = postcode.replace(/\s+/g, "").toUpperCase();
  if (key === "") {
    return { ok: false, error: ERROR_POSTCODE };
  }
  const address = directory.find(key);
  if (!address) {
    return { ok: false, error: ERROR_POSTCODE_MISS };
  }
  return { ok: true, address };
}

function inputError(profile: CustomerProfile, input: AddressInput): string | undefined {
  const errors = validateDetails({
    fullName: profile.fullName,
    phone: input.phone,
    addressLine1: input.line1,
    addressLine2: input.line2,
    city: input.city,
    postcode: input.postcode,
  });
  const field = fieldError(errors);
  if (field) {
    return field;
  }
  return countryError(input.country);
}

function fieldError(errors: DetailsErrors | undefined): string | undefined {
  if (!errors) {
    return undefined;
  }
  const ordered = [errors.addressLine1, errors.city, errors.postcode, errors.phone];
  return ordered.find((message) => message !== "");
}

function countryError(country: string): string | undefined {
  if (country.trim().toLowerCase() === COUNTRY_UK.toLowerCase()) {
    return undefined;
  }
  return ERROR_UK_ONLY;
}

function addressOf(input: AddressInput): Address {
  return { line1: input.line1, line2: input.line2, city: input.city, postcode: input.postcode };
}
