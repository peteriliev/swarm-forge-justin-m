import { Link, useLoaderData } from "react-router";
import { changedPage } from "../server/change.server";
import { OrderLines, PriceBreakdown } from "../ui/summary";
import type { ChangedView } from "../view-models";

export function loader({ request }: { request: Request }): ChangedView {
  return changedPage(request);
}

export default function ChangeConfirmation() {
  const page = useLoaderData<ChangedView>();
  return (
    <main>
      {page.sentences.map((sentence) => (
        <p key={sentence}>{sentence}</p>
      ))}
      <p>{page.cadenceLabel}</p>
      <p>{page.windowLabel}</p>
      <p>{page.cutoffLabel}</p>
      <OrderLines lines={page.lines} />
      <PriceBreakdown prices={page.prices} />
      <Link to={page.dashboardHref}>{page.dashboardLabel}</Link>
    </main>
  );
}
