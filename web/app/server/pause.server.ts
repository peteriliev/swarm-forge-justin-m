import { pauseSubscription, resumeSubscription } from "../domain/pause";
import { STATUS_PAUSED } from "../domain/market";
import { PAUSE_BUTTON, PAUSE_WARNING, PAUSED_SENTENCE, DASHBOARD_LINK } from "../copy";
import type { PausedView, PauseView } from "../view-models";
import { requireActive } from "./active.server";
import { deliveryDeps } from "./composition.server";
import { redirectSeeOther } from "./http.server";
import { requireSubscriber } from "./subscriber.server";

const DASHBOARD_PATH = "/dashboard";
const CONFIRMATION_PATH = "/pause/confirmation";

/** Shows the pause warning and the confirm button. It changes nothing. */
export function pausePage(request: Request): PauseView {
  requireActive(request);
  return { sentence: PAUSE_WARNING, buttonLabel: PAUSE_BUTTON };
}

/** Pauses the subscription and goes to the confirmation. */
export function savePause(request: Request): Response {
  const { shop, subscription, open } = requireActive(request);
  const result = pauseSubscription(subscription, open, deliveryDeps(shop));
  if (!result.ok) {
    return redirectSeeOther(DASHBOARD_PATH);
  }
  return redirectSeeOther(CONFIRMATION_PATH);
}

/** Shows that the subscription is paused. Anyone else goes back to the dashboard. */
export function pausedPage(request: Request): PausedView {
  const { subscription } = requireSubscriber(request);
  if (subscription.status !== STATUS_PAUSED) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return { sentence: PAUSED_SENTENCE, dashboardLabel: DASHBOARD_LINK, dashboardHref: DASHBOARD_PATH };
}

/** Resumes the subscription and returns to the dashboard. */
export function saveResume(request: Request): Response {
  const { shop, subscription, open } = requireSubscriber(request);
  resumeSubscription(subscription, open, shop.clock.now(), deliveryDeps(shop));
  return redirectSeeOther(DASHBOARD_PATH);
}

/** A GET to the resume address only goes to the dashboard. */
export function resumeRedirect(): Response {
  return redirectSeeOther(DASHBOARD_PATH);
}
