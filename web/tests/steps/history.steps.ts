import type { DataTable } from "playwright-bdd";
import { Step } from "./fixtures";
import {
  completeDeliveries,
  expandHistoryRow,
  expectHistoryRowCount,
  type HistoryRow,
  expectHistoryRows,
  openHistoryPage,
} from "./history";

// Generic steps: the feature chains them after a When as well as in Then position.
Step("I open the history page", async ({ page }) => {
  await openHistoryPage(page);
});

Step("the history lists these orders in order:", async ({ page }, table: DataTable) => {
  await expectHistoryRows(page, table.hashes() as HistoryRow[]);
});

Step("the history shows {int} rows", async ({ page }, count: number) => {
  await expectHistoryRowCount(page, count);
});

Step("I expand the history row {string}", async ({ page }, window: string) => {
  await expandHistoryRow(page, window);
});

Step("I complete {int} deliveries", async ({ page }, count: number) => {
  await completeDeliveries(page, count);
});
