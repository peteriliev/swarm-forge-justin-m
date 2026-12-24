import { Link, useLoaderData } from "react-router";
import { cancelPage, saveCancel } from "../server/cancel.server";
import type { CancelView } from "../view-models";

export function loader({ request }: { request: Request }): CancelView {
  return cancelPage(request);
}

export function action({ request }: { request: Request }) {
  return saveCancel(request);
}

export default function Cancel() {
  const page = useLoaderData<CancelView>();
  return (
    <main>
      <p>{page.question}</p>
      <form method="post">
        <button type="submit">{page.buttonLabel}</button>
      </form>
      <Link to={page.keepHref}>{page.keepLabel}</Link>
    </main>
  );
}
