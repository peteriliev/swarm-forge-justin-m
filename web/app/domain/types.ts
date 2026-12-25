export type Frequency = "monthly" | "biweekly";

export type CivilDate = {
  year: number;
  month: number;
  day: number;
};

export type DeliveryWindow = {
  start: CivilDate;
  end: CivilDate;
  cutoff: CivilDate;
};

export type Address = {
  line1: string;
  line2: string;
  city: string;
  postcode: string;
};

export type CardBrand = "Visa" | "Mastercard" | "American Express";

export type CardToken = {
  brand: CardBrand;
  last4: string;
  expiryMonth: number;
  expiryYear: number;
};

export type OtherMethod = "PayPal" | "Direct Debit (Sofort)" | "None";

export type OtherToken = { method: OtherMethod };

export type PaymentToken = CardToken | OtherToken;

export type UnitPrice = {
  rspPence: number;
  commitmentPence: number;
};

export type Estimate = {
  standardPence: number;
  commitmentPence: number;
  subtotalPence: number;
  taxPence: number;
  shippingPence: number;
  totalPence: number;
};

export type OrderLine = {
  sku: string;
  quantity: number;
  unitPence: number;
};

export type StandardOrder = {
  frequency: Frequency;
  lines: OrderLine[];
  window: DeliveryWindow;
};

export type SubscriptionStatus = "Active" | "Paused" | "OnHold" | "Inactive";

export type Subscription = {
  id: string;
  customerId: string;
  status: SubscriptionStatus;
  termsVersion: string;
  marketingOptIn: boolean;
  cancelPending?: boolean;
  holdStarted?: string;
  endReason?: "hold_expired";
  standardOrder: StandardOrder;
};

export type PaymentState = "Paid" | "Declined" | "Refunded";

export type PriceSnapshot = {
  lines: OrderLine[];
  estimate: Estimate;
};

export type DeliveryOrder = {
  id: string;
  subscriptionId: string;
  customerId: string;
  status: "Scheduled" | "Processing" | "Dispatched" | "Delivered" | "Cancelled" | "Undelivered";
  lines: OrderLine[];
  window: DeliveryWindow;
  standardWindow: DeliveryWindow;
  nextWindow?: DeliveryWindow;
  frequency: Frequency;
  estimate: Estimate;
  shipTo: Address;
  phone: string;
  billingAddress: Address;
  token: PaymentToken;
  reason?: "skip" | "pause" | "cancel" | "reactivate" | "out_of_stock" | "hold_expired";
  heldSkus?: string[];
  payment?: PaymentState;
  snapshot?: PriceSnapshot;
};

export type CustomerProfile = {
  customerId: string;
  fullName: string;
  phone: string;
  shipTo: Address;
  billingAddress: Address;
  token: PaymentToken;
};

export type DetailsInput = {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  postcode: string;
};

export type DetailsErrors = {
  fullName: string;
  phone: string;
  addressLine1: string;
  city: string;
  postcode: string;
};
