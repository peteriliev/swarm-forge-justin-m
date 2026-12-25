import { useLoaderData } from "react-router";
import { historyPage } from "../server/history.server";
import { FieldError, OptionalLink } from "../ui/forms";
import { OrderLines, PriceBreakdown } from "../ui/summary";
import type { HistoryRowView, HistoryView } from "../view-models";

export function loader({ request }: { request: Request }): HistoryView {
  return historyPage(request);
}

export default function History() {
  const page = useLoaderData<HistoryView>();
  return (
    <main>
      <FieldError message={page.message} />
      {page.rows.map((row, index) => (
        <HistoryRow key={`${index}-${row.windowLabel}`} row={row} />
      ))}
      <OptionalLink href={page.moreHref} label={page.moreLabel} />
    </main>
  );
}

function HistoryRow({ row }: { row: HistoryRowView }) {
  return (
    <details>
      <summary>
        <span>{row.windowLabel}</span> <span>{row.status}</span> <span>{row.totalLabel}</span>
      </summary>
      <OrderLines lines={row.lines} />
      <PriceBreakdown prices={row.prices} showTotal={false} />
    </details>
  );
}
