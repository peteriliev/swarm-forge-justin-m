import { useActionData, useLoaderData } from "react-router";
import {
  FIND_ADDRESS,
  LABEL_ADDRESS_LINE_1,
  LABEL_ADDRESS_LINE_2,
  LABEL_CITY,
  LABEL_COUNTRY,
  LABEL_PHONE,
  LABEL_POSTCODE,
  SAVE_DETAILS,
} from "../copy";
import { changeDetailsPage, saveDetails, type DetailsPosted } from "../server/details.server";
import { FieldError } from "../ui/forms";
import type { DetailsFormView, DetailsValues } from "../view-models";

export function loader({ request }: { request: Request }): DetailsFormView {
  return changeDetailsPage(request);
}

export function action({ request }: { request: Request }) {
  return saveDetails(request);
}

const FIELDS: { name: keyof DetailsValues; label: string }[] = [
  { name: "line1", label: LABEL_ADDRESS_LINE_1 },
  { name: "line2", label: LABEL_ADDRESS_LINE_2 },
  { name: "city", label: LABEL_CITY },
  { name: "postcode", label: LABEL_POSTCODE },
  { name: "country", label: LABEL_COUNTRY },
  { name: "phone", label: LABEL_PHONE },
];

export default function DetailsChange() {
  const page = useLoaderData<DetailsFormView>();
  const posted = useActionData() as DetailsPosted | undefined;
  const values = posted?.values ?? page.values;
  return (
    <main>
      <form method="post" key={JSON.stringify(values)}>
        {FIELDS.map((field) => (
          <p key={field.name}>
            <label htmlFor={field.name}>{field.label}</label>
            <input id={field.name} name={field.name} type="text" defaultValue={values[field.name]} />
          </p>
        ))}
        <FieldError message={posted?.error} />
        <button type="submit" name="intent" value="lookup">{FIND_ADDRESS}</button>
        <button type="submit" name="intent" value="save">{SAVE_DETAILS}</button>
      </form>
    </main>
  );
}
