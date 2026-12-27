import { useLoaderData } from "react-router";
import { pausePage, savePause } from "../server/pause.server";
import type { PauseView } from "../view-models";
import { Button } from "../ui/button";

export function loader({ request }: { request: Request }): PauseView {
  return pausePage(request);
}

export function action({ request }: { request: Request }) {
  return savePause(request);
}

export default function Pause() {
  const page = useLoaderData<PauseView>();
  return (
    <>
      <p>{page.sentence}</p>
      <form method="post">
        <Button>{page.buttonLabel}</Button>
      </form>
    </>
  );
}
