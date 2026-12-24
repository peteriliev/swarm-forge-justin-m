import { useActionData } from "react-router";
import {
  LABEL_ADDRESS_LINE_1,
  LABEL_ADDRESS_LINE_2,
  LABEL_CITY,
  LABEL_FULL_NAME,
  LABEL_PHONE,
  LABEL_POSTCODE,
} from "../copy";
import { prepareStep } from "../server/configure.server";
import { saveDetails } from "../server/checkout.server";
import { ContinueForm, TextField } from "../ui/forms";

export function loader({ request }: { request: Request }) {
  return prepareStep(request);
}

export function action({ request }: { request: Request }) {
  return saveDetails(request);
}

type DetailErrors = {
  fullName?: string;
  phone?: string;
  addressLine1?: string;
  city?: string;
  postcode?: string;
};

export default function CheckoutDetails() {
  const posted = useActionData() as { errors?: DetailErrors } | undefined;
  const errors = posted?.errors;
  return (
    <main>
      <ContinueForm>
        <TextField label={LABEL_FULL_NAME} name="fullName" />
        <FieldError message={errors?.fullName} />
        <TextField label={LABEL_PHONE} name="phone" />
        <FieldError message={errors?.phone} />
        <TextField label={LABEL_ADDRESS_LINE_1} name="addressLine1" />
        <FieldError message={errors?.addressLine1} />
        <TextField label={LABEL_ADDRESS_LINE_2} name="addressLine2" />
        <TextField label={LABEL_CITY} name="city" />
        <FieldError message={errors?.city} />
        <TextField label={LABEL_POSTCODE} name="postcode" />
        <FieldError message={errors?.postcode} />
      </ContinueForm>
    </main>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return <p>{message}</p>;
}
