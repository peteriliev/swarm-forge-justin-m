import { useActionData, useLoaderData } from "react-router";
import { SAVE_BILLING } from "../copy";
import { billingPage, saveBilling, type BillingPosted } from "../server/payment.server";
import { AddressFields } from "../ui/address";
import { FieldError } from "../ui/forms";
import type { DetailsFormView } from "../view-models";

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
    <main>
      <form method="post" key={JSON.stringify(values)}>
        <AddressFields values={values} withPhone={false} />
        <FieldError message={posted?.error} />
        <button type="submit">{SAVE_BILLING}</button>
      </form>
    </main>
  );
}
