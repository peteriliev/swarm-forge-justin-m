import { onHold } from "./hold-timer";
import { buildScheduled, type DeliveryDeps } from "./delivery";
import { flavourBySku } from "./flavours";
import {
  EVENT_OUT_OF_STOCK,
  OUT_OF_STOCK_NOTICE,
  OUT_OF_STOCK_REASON,
  PRODUCT_HEETS,
  STATUS_ACTIVE,
  STATUS_CANCELLED,
  STATUS_ON_HOLD,
  STATUS_SCHEDULED,
  STICKS_SKU,
} from "./market";
import { cutoffInstant, nextWindow } from "./offer";
import type { StockPort } from "./ports";
import type { DeliveryOrder, OrderLine, Subscription } from "./types";

export type StockGuardDeps = DeliveryDeps & { stock: StockPort };

const HEETS_WORD = "HEETs";

/** Holds a Scheduled order whose paid line is out of stock; rolls a held order that reached its cut-off. */
export function guardStock(
  order: DeliveryOrder,
  subscription: Subscription,
  now: Date,
  deps: StockGuardDeps,
): void {
  if (order.status !== STATUS_SCHEDULED) {
    return;
  }
  if (isHeld(order)) {
    rollIfDue(order, subscription, now, deps);
    return;
  }
  holdIfOutOfStock(order, subscription, now, deps);
}

/** True when the order carries a stock hold. */
export function isHeld(order: DeliveryOrder | undefined): boolean {
  const skus = order?.heldSkus;
  return skus !== undefined && skus.length > 0;
}

/** True when the edit flow is open: Active with no cancellation pending, or OnHold with a held order. */
export function editable(subscription: Subscription, open: DeliveryOrder | undefined): boolean {
  if (subscription.status === STATUS_ON_HOLD) {
    return isHeld(open);
  }
  return subscription.status === STATUS_ACTIVE && !subscription.cancelPending;
}

/** One notice per held flavour. */
export function heldFlavourNotices(order: DeliveryOrder): string[] {
  if (!order.heldSkus) {
    return [];
  }
  const flavours = order.heldSkus.map((sku) => flavourBySku(sku));
  return flavours.flatMap((flavour) => (flavour ? [noticeFor(flavour.label, flavour.type)] : []));
}

/** The paid skus on the order whose stock level is zero or less. */
export function outOfStockSkus(lines: readonly OrderLine[], stock: StockPort): string[] {
  return lines
    .filter((line) => line.sku !== STICKS_SKU && stock.available(line.sku) <= 0)
    .map((line) => line.sku);
}

function noticeFor(label: string, type: string): string {
  const word = type === PRODUCT_HEETS ? HEETS_WORD : type;
  return `${label} ${word} ${OUT_OF_STOCK_NOTICE}`;
}

function holdIfOutOfStock(
  order: DeliveryOrder,
  subscription: Subscription,
  now: Date,
  deps: StockGuardDeps,
  since?: string,
): void {
  const skus = outOfStockSkus(order.lines, deps.stock);
  if (subscription.status !== STATUS_ACTIVE || skus.length === 0) {
    return;
  }
  deps.deliveries.save({ ...order, heldSkus: skus });
  deps.subscriptions.save(onHold(subscription, now, since));
  deps.outbox.append(EVENT_OUT_OF_STOCK);
}

function rollIfDue(order: DeliveryOrder, subscription: Subscription, now: Date, deps: StockGuardDeps): void {
  const profile = deps.profiles.find(order.customerId);
  const due = now.getTime() >= cutoffInstant(order.window.start).getTime();
  if (!due || !profile || subscription.status !== STATUS_ON_HOLD) {
    return;
  }
  const active = { ...subscription, status: STATUS_ACTIVE, holdStarted: undefined };
  const window = nextWindow(order.standardWindow, subscription.standardOrder.frequency);
  const next = buildScheduled(window, active, profile, deps);
  deps.deliveries.save({ ...order, status: STATUS_CANCELLED, reason: OUT_OF_STOCK_REASON });
  deps.deliveries.save(next);
  deps.subscriptions.save(active);
  holdIfOutOfStock(next, active, now, deps, subscription.holdStarted);
}
