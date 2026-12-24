import { Link, useLoaderData } from "react-router";
import { DETAILS_CHANGE_LINK } from "../copy";
import { detailsPage } from "../server/details.server";
import { AddressBlock } from "../ui/address";
import type { DetailsView } from "../view-models";

export function loader({ request }: { request: Request }): DetailsView {
  return detailsPage(request);
}

export default function Details() {
  const page = useLoaderData<DetailsView>();
  return (
    <main>
      <AddressBlock lines={[...page.addressLines, page.country]} phone={page.phone} />
      <Link to={page.changeHref}>{DETAILS_CHANGE_LINK}</Link>
    </main>
  );
}
