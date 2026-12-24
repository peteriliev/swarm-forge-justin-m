import { useLoaderData } from "react-router";
import { detailsDonePage } from "../server/details.server";
import { TextLines } from "../ui/address";
import { Confirmed } from "../ui/summary";
import type { DetailsDoneView } from "../view-models";

export function loader({ request }: { request: Request }): DetailsDoneView {
  return detailsDonePage(request);
}

export default function DetailsConfirmation() {
  const page = useLoaderData<DetailsDoneView>();
  return (
    <Confirmed {...page}>
      <TextLines lines={page.lines} />
    </Confirmed>
  );
}
