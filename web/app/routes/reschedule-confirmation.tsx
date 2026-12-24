import { Link, useLoaderData } from "react-router";
import { rescheduledPage } from "../server/reschedule.server";
import type { RescheduledView } from "../view-models";

export function loader({ request }: { request: Request }): RescheduledView {
  return rescheduledPage(request);
}

export default function RescheduleConfirmation() {
  const page = useLoaderData<RescheduledView>();
  return (
    <main>
      <p>{page.sentence}</p>
      <p>{page.windowLabel}</p>
      <p>{page.cutoffLabel}</p>
      <Link to={page.dashboardHref}>{page.dashboardLabel}</Link>
    </main>
  );
}
