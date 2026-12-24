import type {
  CustomerProfile,
  DeliveryOrder,
  Subscription,
  UnitPrice,
} from "./types";

export type ClockPort = {
  now(): Date;
};

export type CataloguePort = {
  amber(): UnitPrice;
};

export type StockPort = {
  available(sku: string): number;
};

export type ProfilePort = {
  save(profile: CustomerProfile): void;
  find(customerId: string): CustomerProfile | undefined;
};

export type PaymentCapturePort = {
  count(): number;
  take(orderId: string, amountPence: number): void;
};

export type DeliveryEventsPort = {
  enqueue(name: string): void;
  pending(): string[];
};

export type OutboxPort = {
  append(name: string): void;
  names(): string[];
};

export type SubscriptionStore = {
  save(subscription: Subscription): void;
  list(): Subscription[];
};

export type DeliveryStore = {
  save(order: DeliveryOrder): void;
};

export type IdSource = {
  nextSubscription(): string;
  nextDelivery(): string;
};
