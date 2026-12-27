import { useActionData, useLoaderData } from "react-router";
import { SAVE_BILLING } from "../copy";
import { billingPage, saveBilling, type BillingPosted } from "../server/payment.server";
import { AddressFields } from "../ui/address";
import { FieldError } from "../ui/forms";
import type { DetailsFormView } from "../view-models";
import { Button } from "../ui/button";

export function loader({ request }: { request: Request }): DetailsFormView {
  return billingPage(request);
}

export function action({ request }: { request: Request }) {
  return saveBilling(request);
}

export default function DetailsBilling() {
  const page = useLoaderData<DetailsFormView>();
  const posted = useActionData() as BillingPosted | undefined;
  const values = posted?.values ?? page.values;
  return (
    <>
      <form method="post" key={JSON.stringify(values)}>
        <AddressFields values={values} withPhone={false} />
        <FieldError message={posted?.error} />
        <Button>{SAVE_BILLING}</Button>
      </form>
    </>
  );
}
