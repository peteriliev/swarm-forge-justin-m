import { useActionData, useLoaderData } from "react-router";
import { PLACE_ORDER_LABEL } from "../copy";
import { openReview, submitOrder } from "../server/checkout.server";
import { CheckField, FieldError, TermsLink } from "../ui/forms";
import { OrderLines, PriceBreakdown } from "../ui/summary";
import type { ReviewView } from "../view-models";
import { Button } from "../ui/button";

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
    <>
      <ReviewSummary review={review} />
      <form method="post">
        <CheckField label={review.termsLabel} name={TERMS_FIELD} value={review.termsValue} />
        <TermsLink />
        <CheckField label={review.marketingLabel} name={MARKETING_FIELD} value={MARKETING_POSTED} />
        <FieldError message={posted?.error} />
        <Button>{PLACE_ORDER_LABEL}</Button>
      </form>
    </>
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
