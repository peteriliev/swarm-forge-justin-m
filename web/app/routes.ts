import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("configure/type", "routes/configure-type.tsx"),
  route("configure/frequency", "routes/configure-frequency.tsx"),
  route("configure/items", "routes/configure-items.tsx"),
  route("configure/date", "routes/configure-date.tsx"),
  route("checkout/details", "routes/checkout-details.tsx"),
  route("checkout/payment", "routes/checkout-payment.tsx"),
  route("checkout/review", "routes/checkout-review.tsx"),
  route("confirmation/:reference", "routes/confirmation.tsx"),
  route("dashboard", "routes/dashboard.tsx"),
  route("__test/reset", "routes/test-reset.tsx"),
  route("__test/fixture", "routes/test-fixture.tsx"),
  route("__test/clock", "routes/test-clock.tsx"),
  route("__test/status", "routes/test-status.tsx"),
  route("__test/stock", "routes/test-stock.tsx"),
  route("__test/capture", "routes/test-capture.tsx"),
  route("__test/catalogue", "routes/test-catalogue.tsx"),
  route("__test/delivery", "routes/test-delivery.tsx"),
  route("__test/observe", "routes/test-observe.tsx"),
] satisfies RouteConfig;
