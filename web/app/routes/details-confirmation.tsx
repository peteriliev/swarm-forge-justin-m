import { Link, useLoaderData } from "react-router";
import { detailsDonePage } from "../server/details.server";
import { AddressBlock } from "../ui/address";
import type { DetailsDoneView } from "../view-models";

export function loader({ request }: { request: Request }): DetailsDoneView {
  return detailsDonePage(request);
}

export default function DetailsConfirmation() {
  const page = useLoaderData<DetailsDoneView>();
  return (
    <main>
      <p>{page.sentence}</p>
      <AddressBlock lines={page.addressLines} phone={page.phone} />
      <Link to={page.dashboardHref}>{page.dashboardLabel}</Link>
    </main>
  );
}
