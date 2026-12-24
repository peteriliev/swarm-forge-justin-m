import { DASHBOARD_LINK, DETAILS_CHANGED_SENTENCE } from "../copy";
import { COUNTRY_UK } from "../domain/market";
import type { Address, CustomerProfile } from "../domain/types";
import type { DetailsDoneView, DetailsValues, DetailsView } from "../view-models";

const DASHBOARD_HREF = "/dashboard";
const CHANGE_HREF = "/details/change";

function addressLines(address: Address): string[] {
  return [address.line1, address.line2, address.city, address.postcode].filter((part) => part !== "");
}

/** Formats the My Details page. */
export function presentDetails(profile: CustomerProfile): DetailsView {
  return {
    addressLines: addressLines(profile.shipTo),
    country: COUNTRY_UK,
    phone: profile.phone,
    changeHref: CHANGE_HREF,
  };
}

/** The stored profile as form values. */
export function presentDetailsValues(profile: CustomerProfile): DetailsValues {
  return { ...profile.shipTo, country: COUNTRY_UK, phone: profile.phone };
}

/** Formats the confirmation from the stored profile. */
export function presentDetailsDone(profile: CustomerProfile): DetailsDoneView {
  return {
    sentence: DETAILS_CHANGED_SENTENCE,
    addressLines: addressLines(profile.shipTo),
    phone: profile.phone,
    dashboardLabel: DASHBOARD_LINK,
    dashboardHref: DASHBOARD_HREF,
  };
}
