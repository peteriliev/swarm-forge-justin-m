import { useLoaderData } from "react-router";
import { skippedPage } from "../server/skip.server";
import { RevisedDates } from "../ui/summary";
import type { RescheduledView } from "../view-models";

export function loader({ request }: { request: Request }): RescheduledView {
  return skippedPage(request);
}

export default function SkipConfirmation() {
  return <RevisedDates page={useLoaderData<RescheduledView>()} />;
}
