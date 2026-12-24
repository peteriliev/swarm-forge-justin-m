import type {
  Address,
  CustomerProfile,
  DeliveryOrder,
  PaymentToken,
  Subscription,
  UnitPrice,
} from "./types";

export type ClockPort = {
  now(): Date;
};

export type CataloguePort = {
  price(sku: string): UnitPrice;
};

export type StockPort = {
  available(sku: string): number;
};

export type ProfilePort = {
  save(profile: CustomerProfile): void;
  find(customerId: string): CustomerProfile | undefined;
};

export type CaptureResult = {
  approved: boolean;
};

export type PaymentCapturePort = {
  count(): number;
  take(orderId: string, amountPence: number, token: PaymentToken): CaptureResult;
  refund(orderId: string, amountPence: number, token: PaymentToken): void;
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

export type PostcodeDirectory = {
  find(normalizedPostcode: string): Address | undefined;
};
