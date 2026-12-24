import { useLoaderData } from "react-router";
import { pausedPage } from "../server/pause.server";
import { Confirmed } from "../ui/summary";
import type { PausedView } from "../view-models";

export function loader({ request }: { request: Request }): PausedView {
  return pausedPage(request);
}

export default function PauseConfirmation() {
  const page = useLoaderData<PausedView>();
  return <Confirmed {...page}>{null}</Confirmed>;
}
