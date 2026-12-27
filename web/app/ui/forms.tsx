import type { ReactNode } from "react";
import { Link } from "react-router";
import { CONTINUE_LABEL, READ_TERMS_LINK } from "../copy";
import { Button } from "./button";

/** Posts the current step. The submit control is the only Continue button. */
export function ContinueForm({ children }: { children?: ReactNode }) {
  return (
    <form method="post">
      {children}
      <Button>{CONTINUE_LABEL}</Button>
    </form>
  );
}

/** A text field with no required attribute and no echoed value. */
export function TextField({ label, name }: { label: string; name: string }) {
  return (
    <p>
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type="text" />
    </p>
  );
}

/** A checkbox whose accessible name is the label, not the posted value. */
export function CheckField({ label, name, value }: { label: string; name: string; value: string }) {
  return (
    <p>
      <input id={name} name={name} type="checkbox" value={value} />
      <label htmlFor={name}>{label}</label>
    </p>
  );
}

/** A radio or checkbox followed by its label. */
export function ChoiceField(props: {
  id: string;
  name: string;
  type: "radio" | "checkbox";
  checked: boolean;
  label: string;
}) {
  return (
    <p>
      <input id={props.id} name={props.name} type={props.type} value={props.id} defaultChecked={props.checked} />
      <label htmlFor={props.id}>{props.label}</label>
    </p>
  );
}

/** The link to the terms page, shown next to the terms checkbox. */
export function TermsLink() {
  return (
    <p>
      <Link to="/terms">{READ_TERMS_LINK}</Link>
    </p>
  );
}

/** Shows a validation message, or nothing when there is none. */
export function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return <p>{message}</p>;
}

/** A link, or nothing when there is no target. */
export function OptionalLink({ href, label }: { href?: string; label: string }) {
  if (!href) {
    return null;
  }
  return <Link to={href}>{label}</Link>;
}
