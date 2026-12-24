import { cancellable, cancelSubscription } from "../domain/cancel";
import {
  ACCOUNT_LINK,
  CANCEL_BUTTON,
  CANCEL_KEEP,
  CANCEL_QUESTION,
  CANCEL_STILL_DELIVERED,
  CANCELLED_SENTENCE,
  REACTIVATE_LINK,
} from "../copy";
import { STATUS_INACTIVE } from "../domain/market";
import type { CancelledView, CancelView } from "../view-models";
import { deliveryDeps } from "./composition.server";
import { redirectSeeOther } from "./http.server";
import { requireSubscriber, type Subscriber } from "./subscriber.server";

const DASHBOARD_PATH = "/dashboard";
const CONFIRMATION_PATH = "/cancel/confirmation";
const REACTIVATE_PATH = "/reactivate";

/** Asks for confirmation. Anyone who cannot cancel goes back to the dashboard. */
export function cancelPage(request: Request): CancelView {
  requireCancellable(request);
  return {
    question: CANCEL_QUESTION,
    buttonLabel: CANCEL_BUTTON,
    keepLabel: CANCEL_KEEP,
    keepHref: DASHBOARD_PATH,
  };
}

/** Cancels the subscription and goes to the confirmation. */
export function saveCancel(request: Request): Response {
  const { shop, subscription, open } = requireCancellable(request);
  cancelSubscription(subscription, open, deliveryDeps(shop));
  return redirectSeeOther(CONFIRMATION_PATH);
}

/** Shows that the subscription is cancelled or will end after the current order. */
export function cancelledPage(request: Request): CancelledView {
  const { subscription } = requireSubscriber(request);
  if (subscription.status !== STATUS_INACTIVE && !subscription.cancelPending) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return {
    sentence: CANCELLED_SENTENCE,
    pendingNote: subscription.cancelPending ? CANCEL_STILL_DELIVERED : undefined,
    accountLabel: ACCOUNT_LINK,
    accountHref: DASHBOARD_PATH,
    reactivateLabel: REACTIVATE_LINK,
    reactivateHref: REACTIVATE_PATH,
  };
}

function requireCancellable(request: Request): Subscriber {
  const subscriber = requireSubscriber(request);
  if (!cancellable(subscriber.subscription)) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return subscriber;
}
