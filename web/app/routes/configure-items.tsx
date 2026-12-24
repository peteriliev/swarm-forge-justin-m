import { useActionData, useLoaderData } from "react-router";
import { CONTINUE_LABEL, OUT_OF_STOCK_LABEL, UPDATE_ESTIMATE_LABEL } from "../copy";
import { itemsPage, saveItems } from "../server/configure.server";
import { OrderLines, PriceBreakdown } from "../ui/summary";
import { FieldError } from "../ui/forms";
import type { ItemRow, ItemsView } from "../view-models";

export function loader({ request }: { request: Request }): ItemsView {
  return itemsPage(request);
}

export function action({ request }: { request: Request }) {
  return saveItems(request);
}

export default function ConfigureItems() {
  const page = useLoaderData<ItemsView>();
  const posted = useActionData() as { error?: string } | undefined;
  return (
    <main>
      <form method="post">
        {page.rows.map((row) => (
          <ItemField key={row.sku} row={row} />
        ))}
        <p>{page.countLabel}</p>
        <OrderLines lines={page.lines} />
        <PriceBreakdown prices={page.prices} />
        <FieldError message={posted?.error} />
        <button type="submit" name="intent" value="update">
          {UPDATE_ESTIMATE_LABEL}
        </button>
        <button type="submit" name="intent" value="continue">
          {CONTINUE_LABEL}
        </button>
      </form>
    </main>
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
