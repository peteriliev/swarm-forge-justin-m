import { flavoursOfTypes } from "../domain/flavours";
import { parseQuantity, type Quantities } from "../domain/mix";
import type { StockPort } from "../domain/ports";
import { formText } from "./http.server";

const TYPE_FIELD = "type";

/** Reads the posted product types. */
export function typesFrom(form: FormData): string[] {
  return form.getAll(TYPE_FIELD).filter((value): value is string => typeof value === "string");
}

/** Reads a carton count per flavour of the types. An out-of-stock flavour is zero. */
export function quantitiesFrom(form: FormData, types: string[], stock: StockPort): Quantities {
  const quantities: Quantities = {};
  for (const flavour of flavoursOfTypes(types)) {
    quantities[flavour.sku] = postedQuantity(form, flavour.sku, stock);
  }
  return quantities;
}

function postedQuantity(form: FormData, sku: string, stock: StockPort): number {
  if (stock.available(sku) <= 0) {
    return 0;
  }
  return parseQuantity(formText(form, sku));
}

/** Reads the named fields as text. A missing field is an empty string. */
export function textFields<K extends string>(form: FormData, names: readonly K[]): Record<K, string> {
  return Object.fromEntries(names.map((name) => [name, formText(form, name)])) as Record<K, string>;
}
