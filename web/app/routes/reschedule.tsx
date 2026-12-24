import { Link, useActionData, useLoaderData } from "react-router";
import { NEW_START_LABEL, SAVE_NEW_DATE } from "../copy";
import { reschedulePage, saveReschedule } from "../server/reschedule.server";
import { FieldError, TextField } from "../ui/forms";
import type { RescheduleView } from "../view-models";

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
      <main>
        <p>{page.message}</p>
      </main>
    );
  }
  return (
    <main>
      <p>{page.rangeLabel}</p>
      <form method="post">
        <TextField label={NEW_START_LABEL} name="newStart" />
        <FieldError message={posted?.error} />
        <button type="submit">{SAVE_NEW_DATE}</button>
      </form>
      <Link to={page.skipHref}>{page.skipLabel}</Link>
    </main>
  );
}
