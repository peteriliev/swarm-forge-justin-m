import { Link, useLoaderData } from "react-router";
import {
  BILLING_HEADING,
  CANCEL_LINK,
  CHANGE_BILLING_LINK,
  CHANGE_PAYMENT_LINK,
  DETAILS_CHANGE_LINK,
  PAUSE_LINK,
  PAYMENT_METHOD_HEADING,
} from "../copy";
import { detailsPage } from "../server/details.server";
import { TextLines } from "../ui/address";
import { OptionalLink } from "../ui/forms";
import type { DetailsView } from "../view-models";

export function loader({ request }: { request: Request }): DetailsView {
  return detailsPage(request);
}

export default function Details() {
  const page = useLoaderData<DetailsView>();
  return (
    <main>
      <TextLines lines={[...page.addressLines, page.country, page.phone]} />
      <Link to={page.changeHref}>{DETAILS_CHANGE_LINK}</Link>
      <h2>{PAYMENT_METHOD_HEADING}</h2>
      <TextLines lines={[page.paymentLine]} />
      <Link to={page.paymentHref}>{CHANGE_PAYMENT_LINK}</Link>
      <OptionalLink href={page.pauseHref} label={PAUSE_LINK} />
      <OptionalLink href={page.cancelHref} label={CANCEL_LINK} />
      <h2>{BILLING_HEADING}</h2>
      <TextLines lines={page.billingLines} />
      <Link to={page.billingHref}>{CHANGE_BILLING_LINK}</Link>
    </main>
  );
}
