import { Link, useActionData, useLoaderData } from "react-router";
import { SAVE_SCHEDULE, START_DATE_LABEL } from "../copy";
import { changeDatePage, saveChangeDate } from "../server/change.server";
import { CheckField, FieldError, TermsLink } from "../ui/forms";
import type { ChangeDateView } from "../view-models";
import { Button } from "../ui/button";

export function loader({ request }: { request: Request }): ChangeDateView {
  return changeDatePage(request);
}

export function action({ request }: { request: Request }) {
  return saveChangeDate(request);
}

export default function ChangeDate() {
  const page = useLoaderData<ChangeDateView>();
  const posted = useActionData() as { error?: string } | undefined;
  return (
    <>
      <form method="post">
        <p>
          <label htmlFor="regularStart">{START_DATE_LABEL}</label>
          <input id="regularStart" name="regularStart" type="text" defaultValue={page.startValue} />
        </p>
        <p>{page.laterLabel}</p>
        <CheckField label={page.termsLabel} name="terms" value={page.termsValue} />
        <TermsLink />
        <FieldError message={posted?.error} />
        <Button>{SAVE_SCHEDULE}</Button>
      </form>
      <Link to={page.adjustHref}>{page.adjustLabel}</Link>
    </>
  );
}
