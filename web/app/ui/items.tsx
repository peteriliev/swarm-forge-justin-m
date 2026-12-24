import { useActionData, useLoaderData } from "react-router";
import { OUT_OF_STOCK_LABEL, UPDATE_ESTIMATE_LABEL } from "../copy";
import type { ItemRow, ItemsView, TypeOption } from "../view-models";
import { ContinueForm, FieldError } from "./forms";
import { OrderLines, PriceBreakdown } from "./summary";

/** The items step: a field per flavour, count, estimate, and the update and submit buttons. */
export function ItemsForm({
  page,
  error,
  submitLabel,
}: {
  page: ItemsView;
  error?: string;
  submitLabel: string;
}) {
  return (
    <main>
      <form method="post">
        {page.rows.map((row) => (
          <ItemField key={row.sku} row={row} />
        ))}
        <p>{page.countLabel}</p>
        <OrderLines lines={page.lines} />
        <PriceBreakdown prices={page.prices} />
        <FieldError message={error} />
        <button type="submit" name="intent" value="update">
          {UPDATE_ESTIMATE_LABEL}
        </button>
        <button type="submit" name="intent" value="continue">
          {submitLabel}
        </button>
      </form>
    </main>
  );
}

/** Builds an items route component: loader data, posted error, and a submit label. */
export function itemsRoute(submitLabel: string) {
  return function ItemsRoute() {
    const posted = useActionData() as { error?: string } | undefined;
    return <ItemsForm page={useLoaderData<ItemsView>()} error={posted?.error} submitLabel={submitLabel} />;
  };
}

/** The product type checkboxes with a Continue button. */
export function TypeForm({ options, error }: { options: TypeOption[]; error?: string }) {
  return (
    <main>
      <ContinueForm>
        {options.map((option) => (
          <TypeBox key={option.label} option={option} />
        ))}
        <FieldError message={error} />
      </ContinueForm>
    </main>
  );
}

function TypeBox({ option }: { option: TypeOption }) {
  return (
    <p>
      <input id={option.label} name="type" type="checkbox" value={option.label} defaultChecked={option.checked} />
      <label htmlFor={option.label}>{option.label}</label>
    </p>
  );
}

function ItemField({ row }: { row: ItemRow }) {
  return (
    <p>
      <label htmlFor={row.sku}>{row.fieldLabel}</label>
      <input id={row.sku} name={row.sku} type="number" min="0" defaultValue={row.quantity} disabled={row.outOfStock} />
      <StockNote outOfStock={row.outOfStock} />
    </p>
  );
}

function StockNote({ outOfStock }: { outOfStock: boolean }) {
  if (!outOfStock) {
    return null;
  }
  return <span> {OUT_OF_STOCK_LABEL}</span>;
}
