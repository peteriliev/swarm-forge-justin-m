import { useActionData, useLoaderData } from "react-router";
import { FIND_ADDRESS, SAVE_DETAILS } from "../copy";
import { changeDetailsPage, saveDetails, type DetailsPosted } from "../server/details.server";
import { AddressFields } from "../ui/address";
import { FieldError } from "../ui/forms";
import type { DetailsFormView } from "../view-models";

export function loader({ request }: { request: Request }): DetailsFormView {
  return changeDetailsPage(request);
}

export function action({ request }: { request: Request }) {
  return saveDetails(request);
}

export default function DetailsChange() {
  const page = useLoaderData<DetailsFormView>();
  const posted = useActionData() as DetailsPosted | undefined;
  const values = posted?.values ?? page.values;
  return (
    <main>
      <form method="post" key={JSON.stringify(values)}>
        <AddressFields values={values} withPhone />
        <FieldError message={posted?.error} />
        <button type="submit" name="intent" value="lookup">{FIND_ADDRESS}</button>
        <button type="submit" name="intent" value="save">{SAVE_DETAILS}</button>
      </form>
    </main>
  );
}
