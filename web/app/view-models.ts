export type PriceView = {
  standard: string;
  commitment: string;
  subtotal: string;
  tax: string;
  shipping: string;
  total: string;
};

export type LineView = {
  label: string;
  quantityLabel: string;
  priceLabel?: string;
};

export type TypeOption = {
  label: string;
  checked: boolean;
};

export type ItemRow = {
  sku: string;
  fieldLabel: string;
  label: string;
  quantity: string;
  outOfStock: boolean;
};

export type ItemsView = {
  notice?: string;
  rows: ItemRow[];
  countLabel: string;
  lines: LineView[];
  prices: PriceView;
};

export type FollowingView = {
  windowLabel: string;
  cutoffLabel: string;
};

export type DateView = {
  startLabel: string;
  windowLabel: string;
  laterLabel: string;
  following?: FollowingView;
};

export type FrequencyOption = {
  value: string;
  label: string;
  hint: string;
  checked: boolean;
};

export type FrequencyView = {
  options: FrequencyOption[];
};

export type ReviewView = {
  fullName: string;
  brand: string;
  last4: string;
  frequencyLabel: string;
  windowLabel: string;
  lines: LineView[];
  prices: PriceView;
  helper: string;
  termsLabel: string;
  termsValue: string;
  marketingLabel: string;
};

export type TypeView =
  | { blocked: false; options: TypeOption[] }
  | {
      blocked: true;
      message: string;
      changeLabel: string;
      changeHref: string;
    };

export type EmptyDashboardView = {
  empty: true;
  heading: string;
  message: string;
  promoHeading: string;
  promoLabel: string;
  promoHref: string;
  helpHref: string;
};

export type IdleDashboardView = {
  empty: false;
  idle: true;
  heading: string;
  status: string;
  frequencyLabel: string;
  message: string;
  orderLines: string[];
  detailsHref: string;
  historyHref: string;
  helpHref: string;
  resumeHref?: string;
  reactivateHref?: string;
  reactivateLabel: string;
};

export type FilledDashboardView = {
  empty: false;
  idle?: false;
  heading: string;
  status: string;
  reference: string;
  frequencyLabel: string;
  windowLabel: string;
  cutoffLabel: string;
  rescheduleHref?: string;
  editHref?: string;
  changeHref?: string;
  detailsHref: string;
  historyHref: string;
  helpHref: string;
  resumeHref?: string;
  reactivateHref?: string;
  cardWarning?: string;
  orderStatusLabel: string;
  paymentLines: string[];
  showTotal: boolean;
  notices: string[];
  following?: FollowingView;
  lines: LineView[];
  prices: PriceView;
};

export type DashboardView = EmptyDashboardView | IdleDashboardView | FilledDashboardView;

export type RescheduleView =
  | { form: true; rangeLabel: string; skipHref: string; skipLabel: string }
  | { form: false; message: string };

export type SkipOption = {
  value: string;
  label: string;
};

export type SkipView =
  | { kind: "locked"; message: string }
  | { kind: "exhausted"; notes: string[] }
  | { kind: "choices"; warning?: string; options: SkipOption[]; buttonLabel: string };

export type ChangeDateView = {
  startValue: string;
  laterLabel: string;
  adjustHref: string;
  adjustLabel: string;
  termsLabel: string;
  termsValue: string;
};

export type ChangedView = {
  sentences: string[];
  cadenceLabel: string;
  windowLabel: string;
  cutoffLabel: string;
  lines: LineView[];
  prices: PriceView;
  dashboardLabel: string;
  dashboardHref: string;
};

export type EditedView = {
  sentence: string;
  lines: LineView[];
  prices: PriceView;
  dashboardLabel: string;
  dashboardHref: string;
};

export type RescheduledView = {
  sentence: string;
  windowLabel: string;
  cutoffLabel: string;
  dashboardLabel: string;
  dashboardHref: string;
};

export type HomeView = {
  showFixture: boolean;
};

export type ConfirmationView = {
  heading: string;
  sentence: string;
  note?: string;
  reference: string;
  prices: PriceView;
  dashboardLabel: string;
  dashboardHref: string;
};

export type ObserveRow = {
  label: string;
  value: string;
};

export type ObserveView = {
  rows: ObserveRow[];
};

export type DetailsValues = {
  line1: string;
  line2: string;
  city: string;
  postcode: string;
  country: string;
  phone: string;
};

export type DetailsView = {
  addressLines: string[];
  country: string;
  phone: string;
  changeHref: string;
  paymentLine: string;
  billingLines: string[];
  paymentHref: string;
  billingHref: string;
  pauseHref?: string;
  cancelHref?: string;
};

export type DetailsFormView = {
  values: DetailsValues;
};

export type MethodOption = {
  label: string;
  checked: boolean;
};

export type PaymentFormView = {
  options: MethodOption[];
};

export type DetailsDoneView = {
  sentence: string;
  lines: string[];
  dashboardLabel: string;
  dashboardHref: string;
};

export type PauseView = {
  sentence: string;
  buttonLabel: string;
};

export type PausedView = {
  sentence: string;
  dashboardLabel: string;
  dashboardHref: string;
};

export type CancelView = {
  question: string;
  buttonLabel: string;
  keepLabel: string;
  keepHref: string;
};

export type CancelledView = {
  sentence: string;
  pendingNote?: string;
  accountLabel: string;
  accountHref: string;
  reactivateLabel: string;
  reactivateHref: string;
};

export type HistoryRowView = {
  windowLabel: string;
  status: string;
  totalLabel: string;
  lines: LineView[];
  prices: PriceView;
};

export type HistoryView = {
  message?: string;
  rows: HistoryRowView[];
  moreHref?: string;
  moreLabel: string;
};

export type HelpView = {
  cancelHref?: string;
};
