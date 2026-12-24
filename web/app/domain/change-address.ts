import {
  COUNTRY_UK,
  ERROR_ADDRESS_LINE_1,
  ERROR_CITY,
  ERROR_PHONE,
  ERROR_POSTCODE,
  ERROR_POSTCODE_MISS,
  ERROR_UK_ONLY,
  EVENT_ADDRESS_CHANGED,
  STATUS_SCHEDULED,
} from "./market";
import type { DeliveryStore, OutboxPort, PostcodeDirectory, ProfilePort } from "./ports";
import type { Address, CustomerProfile, DeliveryOrder } from "./types";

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
  const error = inputError(input);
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

function inputError(input: AddressInput): string | undefined {
  const candidates = [blankAddressError(input), blankError(input.phone, ERROR_PHONE), countryError(input.country)];
  return candidates.find((message) => message !== undefined);
}

/** The first problem with an address form: line 1, city, postcode, then the country. */
export function addressError(address: Address, country: string): string | undefined {
  const blank = blankAddressError(address);
  if (blank) {
    return blank;
  }
  return countryError(country);
}

function blankAddressError(address: Address): string | undefined {
  const candidates = [
    blankError(address.line1, ERROR_ADDRESS_LINE_1),
    blankError(address.city, ERROR_CITY),
    blankError(address.postcode, ERROR_POSTCODE),
  ];
  return candidates.find((message) => message !== undefined);
}

function blankError(value: string, message: string): string | undefined {
  if (value.trim() === "") {
    return message;
  }
  return undefined;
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
