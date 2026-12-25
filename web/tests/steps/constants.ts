export const LANDING_PATH = "/";
export const DATE_PATH = "/configure/date";
export const DATE_URL = /\/configure\/date\/?(?:\?.*)?$/;
export const MAX_OFFERED_START_DATES = 1;
export const CASE_SENSITIVE = { ignoreCase: false } as const;
export const RESET_PATH = "/__test/reset";
export const FIXTURE_PATH = "/__test/fixture";
export const CLOCK_PATH = "/__test/clock";
export const STATUS_PATH = "/__test/status";
export const OBSERVE_PATH = "/__test/observe";

export const DETAILS_URL = /\/checkout\/details\/?(?:\?.*)?$/;
export const PAYMENT_URL = /\/checkout\/payment\/?(?:\?.*)?$/;
export const REVIEW_URL = /\/checkout\/review\/?(?:\?.*)?$/;
export const REVIEW_PATH = "/checkout/review";
export const DASHBOARD_URL = /\/dashboard\/?(?:\?.*)?$/;
export const DASHBOARD_PATH = "/dashboard";
export const FIXTURE_CUSTOMER_LABEL = "Customer id";
export const FIXTURE_USE_BUTTON = "Use this customer";

export const LABEL_FULL_NAME = "Full name";
export const LABEL_PHONE = "Phone";
export const LABEL_ADDRESS_LINE_1 = "Address line 1";
export const LABEL_CITY = "City";
export const LABEL_POSTCODE = "Postcode";
export const LABEL_CARD_NUMBER = "Card number";
export const LABEL_EXPIRY_MONTH = "Expiry month";
export const LABEL_EXPIRY_YEAR = "Expiry year";

export const CONTINUE_BUTTON = "Continue";
export const PLACE_ORDER_BUTTON = "Place order";
export const SETUP_LINK = "Set up your subscription";
export const MARKETING_LABEL = "Email me about IQOS products and services";
export const TERMS_LABEL_PREFIX = "I accept the terms ";

export const OBSERVE_CAPTURE = "Capture calls";
export const OBSERVE_OUTBOX = "Outbox";
export const OBSERVE_STATUS = "Status";
export const STATUS_ACTIVE = "Active";
export const STATUS_PAUSED = "Paused";
export const STATUS_ON_HOLD = "OnHold";
export const STATUS_INACTIVE = "Inactive";
export const OBSERVE_TERMS = "Terms version";
export const OBSERVE_MARKETING = "Marketing opt-in";
export const OBSERVE_SUBSCRIPTIONS = "Subscriptions";
export const TERMS_VERSION = "cpd-gtc-2020-08";
export const ORDER_CONFIRMED = "Order confirmed";

export const EXAMPLE_FULL_NAME = "Anne-Marie O'Neil";
export const EXAMPLE_PHONE = "07700900123";
export const EXAMPLE_ADDRESS_LINE_1 = "1 Example Street";
export const EXAMPLE_CITY = "London";
export const EXAMPLE_POSTCODE = "SW1A 1AA";
export const EXAMPLE_CARD_NUMBER = "4242424242424242";
export const EXAMPLE_EXPIRY_MONTH = "12";
export const EXAMPLE_EXPIRY_YEAR = "2028";

export const CUSTOMER_COOKIE = "customer_id";
export const REDIRECT_STATUS = 303;
export const HTTP_CLIENT_ERROR = 400;
export const CONFIGURE_CONTINUES = 4;
export const SELECT_TAG = "SELECT";
export const HTML_CONTENT_TYPE = "text/html";

export const PASSWORD_INPUT = 'input[type="password"]';
export const FIELD_CONTROLS = "input, textarea, select";
export const START_DATE_CHOICES = 'input[type="radio"], select option';
export const DIGITS_ONLY = /^\d+$/;

export const EDIT_CONTROL = /^edit$/i;
export const SKIP_CONTROL = /^skip$/i;
export const RESCHEDULE_CONTROL = /^reschedule$/i;
export const LOGIN_HEADING = /log in|sign in|login/i;

export const STOCK_PATH = "/__test/stock";
export const ITEMS_STEP_CONTINUES = 2;
export const PRODUCT_TYPES = ["HEETS", "VEEV"] as const;
export const TYPE_PATH = "/configure/type";
export const UPDATE_ESTIMATE_BUTTON = "Update estimate";
export const CARTONS_LABEL_SUFFIX = " cartons";
export const DRAFT_QUANTITY_LABEL_PREFIX = "Draft quantity ";
export const CARTON_COUNT_TEXT = /^\d+ (?:\/ \d+ )?cartons?(?: max)?$/;
export const FLAVOUR_SKUS: Readonly<Record<string, string>> = {
  Amber: "heets-amber",
  Yellow: "heets-yellow",
  Turquoise: "heets-turquoise",
  "Classic Auburn": "veev-classic-auburn",
};

export const FREQUENCY_PATH = "/configure/frequency";

export const OBSERVE_OPEN_ORDER_STATUS = "Open order status";
export const OBSERVE_STANDARD_QUANTITY_PREFIX = "Standard order quantity ";
export const OBSERVE_ADDRESS_COPIED = "Locked order address copies delivery details";
export const OBSERVE_TRUE = "true";
export const FREQUENCY_BIWEEKLY = "Every 2 weeks";

export const CAPTURE_PATH = "/__test/capture";
export const CATALOGUE_PATH = "/__test/catalogue";
export const OBSERVE_LAST_CAPTURED = "Last captured amount";
export const OBSERVE_SHIPMENT_EVENTS = "Shipment events";

export const DELIVERY_PATH = "/__test/delivery";
export const DELIVERY_ACCEPTED = 204;
export const DELIVERY_REFUSED = 409;
export const OBSERVE_ORDERS = "Orders";
export const OBSERVE_DELIVERED_SNAPSHOT = "Delivered order snapshot total";

export const RESCHEDULE_PATH = "/reschedule";
export const LABEL_NEW_START_DATE = "New start date";
export const SAVE_NEW_DATE_BUTTON = "Save new date";
export const OBSERVE_STANDARD_WINDOW_START = "Standard window start";

export const SKIP_PATH = "/skip";
export const CONFIRM_SKIP_BUTTON = "Skip delivery";
export const OBSERVE_CANCELLED_REASON = "Cancelled order reason";

export const EDIT_PATH = "/edit/type";
export const SAVE_CHANGES_BUTTON = "Save changes";

export const CHANGE_PATH = "/change/frequency";
export const LABEL_REGULAR_START_DATE = "Regular start date";
export const SAVE_SCHEDULE_BUTTON = "Save schedule";

export const CHANGE_DETAILS_PATH = "/details/change";
export const LABEL_COUNTRY = "Country";
export const FIND_ADDRESS_BUTTON = "Find address";
export const SAVE_DETAILS_BUTTON = "Save details";
export const OBSERVE_PROFILE_SHIP_TO = "Profile ship-to";
export const OBSERVE_OPEN_ORDER_SHIP_TO = "Open order ship-to";

export const PAYMENT_DETAILS_PATH = "/details/payment";
export const BILLING_DETAILS_PATH = "/details/billing";
export const SAVE_PAYMENT_BUTTON = "Save payment method";
export const REMOVE_PAYMENT_BUTTON = "Remove payment method";
export const SAVE_BILLING_BUTTON = "Save billing address";
export const OBSERVE_PROFILE_PAYMENT = "Profile payment method";
export const OBSERVE_OPEN_ORDER_PAYMENT = "Open order payment method";
export const OBSERVE_LAST_CAPTURED_PAYMENT = "Last captured payment method";
export const OBSERVE_PROFILE_BILLING = "Profile billing address";
export const OBSERVE_OPEN_ORDER_BILLING = "Open order billing address";

export const PAUSE_PATH = "/pause";
export const CONFIRM_PAUSE_BUTTON = "Confirm pause";
export const RESUME_BUTTON = "Resume subscription";

export const CANCEL_PATH = "/cancel";
export const CONFIRM_CANCEL_BUTTON = "Yes, please cancel";
export const OBSERVE_CANCELLATION_PENDING = "Cancellation pending";
export const OUTBOX_ENTRY_SEPARATOR = /[\s,]+/;

export const REACTIVATE_PATH = "/reactivate";

export const AMBER_YELLOW_EXTRA_FLAVOUR = "Yellow";
export const AMBER_YELLOW_EXTRA_CARTONS = "1";
export const EDIT_SAVED_TEXT =
  "You have successfully changed your next and all future orders. Please see below for details.";

export const CUTOFF_PASSED_INSTANT = "2020-12-25T00:01:00.000Z";
export const DISPATCHED_STATUS_TEXT = "Order status: Dispatched";
export const OBSERVE_REFUND_CALLS = "Refund calls";
export const OBSERVE_LAST_REFUNDED = "Last refunded amount";

export const OBSERVE_HOLD_STARTED = "Hold started";
export const DECLINE_MODE = "decline";

export const HISTORY_PATH = "/history";
export const HISTORY_ROW_SELECTOR = "details";
export const HISTORY_SUMMARY_SELECTOR = "summary";
// The first bi-weekly cut-off is 25 Dec 2020; each later one is a fortnight on.
export const FIRST_CUTOFF_UTC_MS = Date.UTC(2020, 11, 25);
export const FORTNIGHT_DAYS = 14;
export const MS_PER_DAY = 86_400_000;
export const CUTOFF_CLOCK_SUFFIX = "T00:01:00.000Z";
export const ISO_DATE_LENGTH = 10;

export const HELP_PATH = "/help";
export const TERMS_PATH = "/terms";
export const TERMS_ITEM_SELECTOR = "ol > li";
export const TERMS_HEADING_SELECTOR = "h2, h3";
export const TERMS_PARAGRAPH_SELECTOR = "p";
export const TERMS_HEADING_COUNT = 15;
