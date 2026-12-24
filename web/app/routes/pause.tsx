import { useLoaderData } from "react-router";
import { pausePage, savePause } from "../server/pause.server";
import type { PauseView } from "../view-models";

export function loader({ request }: { request: Request }): PauseView {
  return pausePage(request);
}

export function action({ request }: { request: Request }) {
  return savePause(request);
}

export default function Pause() {
  const page = useLoaderData<PauseView>();
  return (
    <main>
      <p>{page.sentence}</p>
      <form method="post">
        <button type="submit">{page.buttonLabel}</button>
      </form>
    </main>
  );
}
