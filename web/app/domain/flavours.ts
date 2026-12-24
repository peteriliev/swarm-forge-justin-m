import type { UnitPrice } from "./types";
import { AMBER_COMMITMENT_PENCE, AMBER_RSP_PENCE, PRODUCT_HEETS, PRODUCT_VEEV } from "./market";

export type Flavour = {
  sku: string;
  label: string;
  type: string;
  rspPence: number;
  commitmentPence: number;
};

const AUBURN_RSP_PENCE = 2000;
const AUBURN_COMMITMENT_PENCE = 1800;

function heets(sku: string, label: string): Flavour {
  return {
    sku,
    label,
    type: PRODUCT_HEETS,
    rspPence: AMBER_RSP_PENCE,
    commitmentPence: AMBER_COMMITMENT_PENCE,
  };
}

/** Every flavour in the screenshot market, in display order. */
export const FLAVOURS: readonly Flavour[] = [
  heets("heets-amber", "Amber"),
  heets("heets-yellow", "Yellow"),
  heets("heets-turquoise", "Turquoise"),
  {
    sku: "veev-classic-auburn",
    label: "Classic Auburn",
    type: PRODUCT_VEEV,
    rspPence: AUBURN_RSP_PENCE,
    commitmentPence: AUBURN_COMMITMENT_PENCE,
  },
];

/** The list price of a flavour. An unknown sku costs nothing. */
export function listPrice(sku: string): UnitPrice {
  const flavour = flavourBySku(sku);
  if (!flavour) {
    return { rspPence: 0, commitmentPence: 0 };
  }
  return { rspPence: flavour.rspPence, commitmentPence: flavour.commitmentPence };
}

/** The flavours of the selected product types, in display order. */
export function flavoursOfTypes(types: readonly string[]): Flavour[] {
  return FLAVOURS.filter((flavour) => types.includes(flavour.type));
}

/** Finds a flavour by its sku. */
export function flavourBySku(sku: string): Flavour | undefined {
  return FLAVOURS.find((flavour) => flavour.sku === sku);
}
