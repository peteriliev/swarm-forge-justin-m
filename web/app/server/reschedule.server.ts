import { EVENT_RESCHEDULED } from "../domain/market";
import { rescheduleOrder } from "../domain/reschedule";
import { gapBase } from "../domain/gap";
import type { CivilDate, DeliveryOrder } from "../domain/types";
import type { RescheduledView, RescheduleView } from "../view-models";
import { getShop, projectNow } from "./composition.server";
import { formText, readCustomerId, redirectSeeOther } from "./http.server";
import { presentReschedule, presentRescheduled } from "./present.server";
import { findDelivery, findSubscription, listOrders } from "./state.server";

const DASHBOARD_PATH = "/dashboard";
const CONFIRMATION_PATH = "/reschedule/confirmation";
const START_FIELD = "newStart";

/** Shows the date form, or the lock message when the order can no longer change. */
export function reschedulePage(request: Request): RescheduleView {
  const open = requireOpenOrder(request);
  return presentReschedule(open.order, open.base);
}

/** Moves the open order's window, or returns the message to show. */
export async function saveReschedule(request: Request): Promise<Response | { error: string }> {
  const { order, base } = requireOpenOrder(request);
  const form = await request.formData();
  const result = rescheduleOrder(order, formText(form, START_FIELD), getShop().clock.now(), base);
  if (!result.ok) {
    return { error: result.error };
  }
  const shop = getShop();
  shop.deliveries.save(result.order);
  shop.outbox.append(EVENT_RESCHEDULED);
  return redirectSeeOther(CONFIRMATION_PATH);
}

/** Shows the revised dates of the open order. */
export function rescheduledPage(request: Request): RescheduledView {
  return presentRescheduled(requireOpenOrder(request).order);
}

function requireOpenOrder(request: Request): { order: DeliveryOrder; base: CivilDate } {
  const shop = getShop();
  projectNow(shop);
  const subscription = findSubscription(shop.state, readCustomerId(request));
  const order = subscription ? findDelivery(shop.state, subscription.id) : undefined;
  if (!subscription || !order) {
    throw redirectSeeOther(DASHBOARD_PATH);
  }
  return { order, base: gapBase(listOrders(shop.state, subscription.id), order) };
}
