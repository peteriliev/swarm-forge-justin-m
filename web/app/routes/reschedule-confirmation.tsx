import { useLoaderData } from "react-router";
import { rescheduledPage } from "../server/reschedule.server";
import { RevisedDates } from "../ui/summary";
import type { RescheduledView } from "../view-models";

export function loader({ request }: { request: Request }): RescheduledView {
  return rescheduledPage(request);
}

export default function RescheduleConfirmation() {
  return <RevisedDates page={useLoaderData<RescheduledView>()} />;
}
