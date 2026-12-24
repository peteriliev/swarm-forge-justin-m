import { useActionData, useLoaderData } from "react-router";
import { PLACE_ORDER_LABEL } from "../copy";
import { openReview, submitOrder } from "../server/checkout.server";
import { CheckField } from "../ui/forms";
import { OrderLines, PriceBreakdown } from "../ui/summary";
import type { ReviewView } from "../view-models";

const MARKETING_FIELD = "marketing";
const MARKETING_POSTED = "yes";
const TERMS_FIELD = "terms";

export function loader({ request }: { request: Request }): ReviewView | Response {
  return openReview(request);
}

export function action({ request }: { request: Request }) {
  return submitOrder(request);
}

export default function CheckoutReview() {
  const review = useLoaderData<ReviewView>();
  const posted = useActionData() as { error?: string } | undefined;
  return (
    <main>
      <ReviewSummary review={review} />
      <form method="post">
        <CheckField label={review.termsLabel} name={TERMS_FIELD} value={review.termsValue} />
        <CheckField label={review.marketingLabel} name={MARKETING_FIELD} value={MARKETING_POSTED} />
        <FieldError message={posted?.error} />
        <button type="submit">{PLACE_ORDER_LABEL}</button>
      </form>
    </main>
  );
}

function ReviewSummary({ review }: { review: ReviewView }) {
  return (
    <>
      <p>{review.fullName}</p>
      <p>{review.brand}</p>
      <p>{review.last4}</p>
      <p>{review.frequencyLabel}</p>
      <p>{review.windowLabel}</p>
      <OrderLines lines={review.lines} />
      <PriceBreakdown prices={review.prices} />
      <p>{review.helper}</p>
    </>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null;
  }
  return <p>{message}</p>;
}
