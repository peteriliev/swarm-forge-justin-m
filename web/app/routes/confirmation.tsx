import { Link, useLoaderData } from "react-router";
import { confirmationPage } from "../server/read.server";
import { PriceBreakdown } from "../ui/summary";
import type { ConfirmationView } from "../view-models";

export function loader({ params }: { params: { reference: string } }): ConfirmationView {
  return confirmationPage(params.reference);
}

export default function Confirmation() {
  const page = useLoaderData<ConfirmationView>();
  return (
    <main>
      <h1>{page.heading}</h1>
      <p>{page.sentence}</p>
      <p>{page.reference}</p>
      <PriceBreakdown prices={page.prices} />
      <Link to={page.dashboardHref}>{page.dashboardLabel}</Link>
    </main>
  );
}
