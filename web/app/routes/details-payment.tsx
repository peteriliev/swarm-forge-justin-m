import { useActionData, useLoaderData } from "react-router";
import {
  LABEL_CARD_NUMBER,
  LABEL_EXPIRY_MONTH,
  LABEL_EXPIRY_YEAR,
  REMOVE_PAYMENT,
  SAVE_PAYMENT,
} from "../copy";
import { paymentPage, savePayment, type PaymentPosted } from "../server/payment.server";
import { ChoiceField, FieldError, TextField } from "../ui/forms";
import type { MethodOption, PaymentFormView } from "../view-models";
import { Button } from "../ui/button";

export function loader({ request }: { request: Request }): PaymentFormView {
  return paymentPage(request);
}

export function action({ request }: { request: Request }) {
  return savePayment(request);
}

export default function DetailsPayment() {
  const page = useLoaderData<PaymentFormView>();
  const posted = useActionData() as PaymentPosted | undefined;
  return (
    <>
      <form method="post">
        {page.options.map((option) => (
          <MethodRadio key={option.label} option={option} />
        ))}
        <TextField label={LABEL_CARD_NUMBER} name="cardNumber" />
        <TextField label={LABEL_EXPIRY_MONTH} name="expiryMonth" />
        <TextField label={LABEL_EXPIRY_YEAR} name="expiryYear" />
        <FieldError message={posted?.error} />
        <Button name="intent" value="save">{SAVE_PAYMENT}</Button>
        <Button name="intent" value="remove">{REMOVE_PAYMENT}</Button>
      </form>
    </>
  );
}

function MethodRadio({ option }: { option: MethodOption }) {
  return <ChoiceField id={option.label} name="method" type="radio" checked={option.checked} label={option.label} />;
}
