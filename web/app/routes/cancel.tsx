import { Link, useLoaderData } from "react-router";
import { cancelPage, saveCancel } from "../server/cancel.server";
import type { CancelView } from "../view-models";
import { Button } from "../ui/button";

export function loader({ request }: { request: Request }): CancelView {
  return cancelPage(request);
}

export function action({ request }: { request: Request }) {
  return saveCancel(request);
}

export default function Cancel() {
  const page = useLoaderData<CancelView>();
  return (
    <>
      <p>{page.question}</p>
      <form method="post">
        <Button>{page.buttonLabel}</Button>
      </form>
      <Link to={page.keepHref}>{page.keepLabel}</Link>
    </>
  );
}
