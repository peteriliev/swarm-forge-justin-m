export const LONDON_ZONE = "Europe/London";
export const LEAD_DAYS = 7;
export const WINDOW_EXTRA_DAYS = 3;
export const FIRST_OF_MONTH = 1;
export const JANUARY = 1;
export const DECEMBER = 12;
export const MONTH_INDEX_OFFSET = 1;

export const AMBER_RSP_PENCE = 5000;
export const AMBER_COMMITMENT_PENCE = 4750;
export const AMBER_CARTONS = 2;
export const STICKS_QUANTITY = 1;
export const STICKS_PENCE = 0;
export const TAX_PENCE = 400;
export const SHIPPING_PENCE = 0;

export const AMBER_SKU = "heets-amber";
export const STICKS_SKU = "iqos-cleaning-sticks";
export const DEFAULT_ON_HAND = 100;
export const OUT_OF_STOCK = 0;

export const PRODUCT_HEETS = "HEETS";
export const PRODUCT_VEEV = "VEEV";
export const MIN_CARTONS = 2;
export const MAX_CARTONS = 5;
export const FREQUENCY_MONTHLY = "monthly" as const;
export const FREQUENCY_BIWEEKLY = "biweekly" as const;
export const BIWEEKLY_CARTONS = 2;
export const FOLLOWING_DAYS = 14;
export const STATUS_ACTIVE = "Active" as const;
export const STATUS_PAUSED = "Paused" as const;
export const STATUS_ON_HOLD = "OnHold" as const;
export const STATUS_INACTIVE = "Inactive" as const;
export const STATUS_SCHEDULED = "Scheduled" as const;
export const STATUS_PROCESSING = "Processing" as const;
export const STATUS_DISPATCHED = "Dispatched" as const;
export const STATUS_DELIVERED = "Delivered" as const;
export const EVENT_DISPATCH = "dispatch" as const;
export const EVENT_DELIVERED = "delivered" as const;
export const EVENT_DISPATCHED_MESSAGE = "dispatched";
export const STATUS_NONE = "none";
export const EVENT_PAYMENT_FAILED = "payment_failed";
export const EVENT_CONFIRMED = "subscription_confirmed";
export const TERMS_VERSION = "cpd-gtc-2020-08";

export const PAN_LENGTH = 16;
export const AMEX_LENGTH = 15;
export const LAST4_LENGTH = 4;
export const MIN_MONTH = 1;
export const MAX_MONTH = 12;
export const YEAR_LENGTH = 4;
export const LUHN_MODULUS = 10;
export const DOUBLE_DIGIT = 2;
export const MAX_SINGLE_DIGIT = 9;
export const PREFIX_LENGTH = 2;

export const BRAND_VISA = "Visa" as const;
export const BRAND_MASTERCARD = "Mastercard" as const;
export const BRAND_AMEX = "American Express" as const;
export const VISA_PREFIX = "4";
export const MASTERCARD_PREFIX_MIN = 51;
export const MASTERCARD_PREFIX_MAX = 55;
export const AMEX_PREFIXES = ["34", "37"] as const;

export const RESET_INSTANT = "2020-12-01T00:00:00.000Z";
export const INITIAL_SEQUENCE = 1;
export const REFERENCE_WIDTH = 8;
export const SUBSCRIPTION_PREFIX = "SUB-";
export const ORDER_PREFIX = "ORD-";

export const ERROR_FULL_NAME = "Enter your full name.";
export const ERROR_PHONE = "Enter your phone number.";
export const ERROR_ADDRESS_LINE_1 = "Enter the first line of your address.";
export const ERROR_CITY = "Enter your city.";
export const ERROR_POSTCODE = "Enter your postcode.";
export const ERROR_CARD = "Enter a card number we can store.";
export const ERROR_TERMS = "Accept the terms to place the order.";
export const ERROR_NO_TYPE = "Select at least one product type.";
export const ERROR_EMPTY_TYPE =
  "Choose at least one carton for each product type you select.";
export const ERROR_LIMITS =
  "A minimum of 2 cartons and a maximum of 5 cartons apply to the whole order.";
export const ERROR_BIWEEKLY = "Every 2 weeks orders must be exactly 2 cartons.";
export const ERROR_LOCKED = "This order is being processed and cannot be changed.";
export const ERROR_MAX_DELAY =
  "This delivery has reached the maximum delay. A delivery must be completed before you can skip or reschedule again.";
export const ERROR_TOO_SOON = "Choose a start date at least 7 days from now.";
export const ERROR_DATE_FORMAT = "Enter the date as yyyy-mm-dd.";
export const EVENT_RESCHEDULED = "reschedule_confirmed";
export const MAX_RESCHEDULE_DAYS = 7;
export const MAX_GAP_DAYS = 90;
export const WEEK_DAYS = 7;
export const STATUS_UNDELIVERED = "Undelivered" as const;
export const PAYMENT_REFUNDED = "Refunded" as const;
export const EVENT_FAILED = "failed" as const;
export const EVENT_DELIVERY_FAILED = "delivery_failed";
export const STATUS_CANCELLED = "Cancelled" as const;
export const SKIP_REASON = "skip" as const;
export const EVENT_SKIPPED = "skip_confirmed";
export const MONTHLY_SKIP_LENGTHS = ["1 month", "2 months"] as const;
export const BIWEEKLY_SKIP_WEEKS = [2, 4, 6, 8] as const;
export const ERROR_MAX_SKIP =
  "You've delayed delivery for the maximum of 90 days. Your service needs to resume for a minimum of one delivery before you can skip or reschedule again.";
export const ERROR_NOT_EDITABLE = "This subscription cannot be changed right now.";
export const EVENT_ORDER_CHANGED = "order_changed";
export const ERROR_TERMS_CHANGES = "Accept the terms to save your changes.";
export const ERROR_DAY_RANGE = "Choose a day between 1 and 28 of the month.";
export const ERROR_AFTER_CURRENT = "Choose a date after your current delivery.";
export const MAX_START_DAY = 28;
export const EVENT_FREQUENCY_CHANGED = "frequency_changed";
export const EVENT_DATES_CHANGED = "dates_changed";
export const ERROR_ALREADY_SUBSCRIBED =
  "It looks like you already have a subscription set up. However, if you'd like a change, you can change your order.";

export const ERROR_UK_ONLY = "We deliver to the United Kingdom only.";
export const ERROR_POSTCODE_MISS = "We could not find that postcode. Enter the address by hand.";
export const EVENT_ADDRESS_CHANGED = "address_changed";
export const COUNTRY_UK = "United Kingdom";

export const ERROR_NEED_PAYMENT = "You need a payment method while your subscription is active.";
export const EVENT_PAYMENT_CHANGED = "payment_changed";
export const METHOD_CARD = "Card";
export const METHOD_PAYPAL = "PayPal" as const;
export const METHOD_DIRECT_DEBIT = "Direct Debit (Sofort)" as const;
export const METHOD_NONE = "None" as const;
export const WARNING_DAYS = 30;
export const LAST_DAY_OFFSET = -1;

export const OUT_OF_STOCK_NOTICE =
  "are currently out of stock and your order can’t be delivered. You can keep the same items for your next delivery, or choose another flavour.";
export const HOLD_DAYS = 90;
export const HOLD_EXPIRED = "hold_expired" as const;
export const OUT_OF_STOCK_REASON = "out_of_stock" as const;
export const EVENT_OUT_OF_STOCK = "out_of_stock";
export const ERROR_OUT_OF_STOCK = "A flavour you chose is out of stock.";
export const REACTIVATE_REASON = "reactivate" as const;
export const EVENT_REACTIVATED = "reactivated";
export const CANCEL_REASON = "cancel" as const;
export const EVENT_CANCELLED = "cancelled";
export const PAUSE_REASON = "pause" as const;
export const EVENT_PAUSED = "paused";
export const EVENT_RESUMED = "resumed";

export const MARKETING_YES = "yes";
export const MARKETING_NO = "no";
