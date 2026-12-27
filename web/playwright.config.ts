import { defineConfig, devices } from "@playwright/test";
import { defineBddConfig } from "playwright-bdd";

const shopPort = "4173";
const baseURL = `http://127.0.0.1:${shopPort}`;
const testTimeoutMs = 90_000;
const actionTimeoutMs = 5_000;
const serverStartTimeoutMs = 120_000;

const testDir = defineBddConfig({
  featuresRoot: "..",
  features: [
    "../features/cpd-01-subscribe.feature",
    "../features/cpd-02-one-subscription.feature",
    "../features/cpd-03-mix-and-limits.feature",
    "../features/cpd-04-every-two-weeks.feature",
    "../features/cpd-05-cutoff-locks.feature",
    "../features/cpd-06-charge-before-shipment.feature",
    "../features/cpd-07-dispatch-and-delivery.feature",
    "../features/cpd-08-reschedule.feature",
    "../features/cpd-09-skip.feature",
    "../features/cpd-11-edit-items.feature",
    "../features/cpd-12-change-schedule.feature",
    "../features/cpd-13-change-address.feature",
    "../features/cpd-14-change-payment.feature",
    "../features/cpd-10-pause-resume.feature",
    "../features/cpd-15-cancel.feature",
    "../features/cpd-16-reactivate.feature",
    "../features/cpd-17-out-of-stock-hold.feature",
    "../features/cpd-18-failed-delivery.feature",
    "../features/cpd-19-hold-timeout.feature",
    "../features/cpd-20-order-history.feature",
    "../features/cpd-21-help-and-terms.feature",
    "../features/ui-01-shell-and-visual-baselines.feature",
  ],
  steps: "tests/steps/**/*.ts",
});

export default defineConfig({
  testDir,
  fullyParallel: false,
  // One in-memory simulator serves every scenario. Parallel workers would race.
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: testTimeoutMs,
  reporter: "list",
  snapshotPathTemplate: "{testDir}/../tests/baselines/{arg}{ext}",
  expect: { timeout: actionTimeoutMs },
  use: {
    baseURL,
    // Checkout must work with no client script. A disabled submit cannot be posted.
    javaScriptEnabled: false,
    actionTimeout: actionTimeoutMs,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "no-js",
      grepInvert: /@js|@visual/,
      use: { ...devices["Desktop Chrome"], javaScriptEnabled: false },
    },
    {
      name: "js",
      grep: /@js/,
      use: { ...devices["Desktop Chrome"], javaScriptEnabled: true },
    },
    {
      name: "visual",
      grep: /@visual/,
      use: { ...devices["Desktop Chrome"], javaScriptEnabled: false },
    },
  ],
  webServer: {
    command: "npm run build && npm run start",
    url: baseURL,
    reuseExistingServer: false,
    timeout: serverStartTimeoutMs,
    env: {
      NODE_ENV: "production",
      SUBSCRIPTIONS_TEST_SEAMS: "1",
      PORT: shopPort,
    },
  },
});
