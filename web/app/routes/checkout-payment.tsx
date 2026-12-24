import { useActionData } from "react-router";
import { LABEL_CARD_NUMBER, LABEL_EXPIRY_MONTH, LABEL_EXPIRY_YEAR } from "../copy";
import { savePayment } from "../server/checkout.server";
import { prepareStep } from "../server/configure.server";
import { ContinueForm, TextField } from "../ui/forms";

export function loader({ request }: { request: Request }) {
  return prepareStep(request);
}

export function action({ request }: { request: Request }) {
  return savePayment(request);
}

export default function CheckoutPayment() {
  const posted = useActionData() as { error?: string } | undefined;
  return (
    <main>
      <ContinueForm>
        <TextField label={LABEL_CARD_NUMBER} name="cardNumber" />
        <TextField label={LABEL_EXPIRY_MONTH} name="expiryMonth" />
        <TextField label={LABEL_EXPIRY_YEAR} name="expiryYear" />
        <FieldError message={posted?.error} />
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
