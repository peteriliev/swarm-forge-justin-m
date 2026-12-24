import { Link, useLoaderData } from "react-router";
import { cancelledPage } from "../server/cancel.server";
import { FieldError } from "../ui/forms";
import type { CancelledView } from "../view-models";

export function loader({ request }: { request: Request }): CancelledView {
  return cancelledPage(request);
}

export default function CancelConfirmation() {
  const page = useLoaderData<CancelledView>();
  return (
    <main>
      <p>{page.sentence}</p>
      <FieldError message={page.pendingNote} />
      <Link to={page.accountHref}>{page.accountLabel}</Link>
      <Link to={page.reactivateHref}>{page.reactivateLabel}</Link>
    </main>
  );
}
