import {
  LABEL_ADDRESS_LINE_1,
  LABEL_ADDRESS_LINE_2,
  LABEL_CITY,
  LABEL_COUNTRY,
  LABEL_PHONE,
  LABEL_POSTCODE,
} from "../copy";
import type { DetailsValues } from "../view-models";

const ADDRESS_FIELDS: { name: keyof DetailsValues; label: string }[] = [
  { name: "line1", label: LABEL_ADDRESS_LINE_1 },
  { name: "line2", label: LABEL_ADDRESS_LINE_2 },
  { name: "city", label: LABEL_CITY },
  { name: "postcode", label: LABEL_POSTCODE },
  { name: "country", label: LABEL_COUNTRY },
];

const PHONE_FIELD: { name: keyof DetailsValues; label: string } = { name: "phone", label: LABEL_PHONE };

/** One paragraph per line. */
export function TextLines({ lines }: { lines: string[] }) {
  return (
    <>
      {lines.map((line, index) => (
        <p key={`${index}-${line}`}>{line}</p>
      ))}
    </>
  );
}

/** The labelled address inputs, and the phone input when asked. Values are the starting text. */
export function AddressFields({ values, withPhone }: { values: DetailsValues; withPhone: boolean }) {
  const fields = withPhone ? [...ADDRESS_FIELDS, PHONE_FIELD] : ADDRESS_FIELDS;
  return (
    <>
      {fields.map((field) => (
        <p key={field.name}>
          <label htmlFor={field.name}>{field.label}</label>
          <input id={field.name} name={field.name} type="text" defaultValue={values[field.name]} />
        </p>
      ))}
    </>
  );
}
