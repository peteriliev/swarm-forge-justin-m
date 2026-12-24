import { useLoaderData } from "react-router";
import { confirmationPage } from "../server/read.server";
import { FieldError } from "../ui/forms";
import { Confirmed, PriceBreakdown } from "../ui/summary";
import type { ConfirmationView } from "../view-models";

export function loader({ params }: { params: { reference: string } }): ConfirmationView {
  return confirmationPage(params.reference);
}

export default function Confirmation() {
  const page = useLoaderData<ConfirmationView>();
  return (
    <Confirmed
      heading={page.heading}
      sentence={page.sentence}
      dashboardHref={page.dashboardHref}
      dashboardLabel={page.dashboardLabel}
    >
      <FieldError message={page.note} />
      <p>{page.reference}</p>
      <PriceBreakdown prices={page.prices} />
    </Confirmed>
  );
}
