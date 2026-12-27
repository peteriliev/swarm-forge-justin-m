import { Link, useActionData, useLoaderData } from "react-router";
import { NEW_START_LABEL, SAVE_NEW_DATE } from "../copy";
import { reschedulePage, saveReschedule } from "../server/reschedule.server";
import { FieldError, TextField } from "../ui/forms";
import type { RescheduleView } from "../view-models";
import { Button } from "../ui/button";

export function loader({ request }: { request: Request }): RescheduleView {
  return reschedulePage(request);
}

export function action({ request }: { request: Request }) {
  return saveReschedule(request);
}

export default function Reschedule() {
  const page = useLoaderData<RescheduleView>();
  const posted = useActionData() as { error?: string } | undefined;
  if (!page.form) {
    return (
      <>
        <p>{page.message}</p>
      </>
    );
  }
  return (
    <>
      <p>{page.rangeLabel}</p>
      <form method="post">
        <TextField label={NEW_START_LABEL} name="newStart" />
        <FieldError message={posted?.error} />
        <Button>{SAVE_NEW_DATE}</Button>
      </form>
      <Link to={page.skipHref}>{page.skipLabel}</Link>
    </>
  );
}
