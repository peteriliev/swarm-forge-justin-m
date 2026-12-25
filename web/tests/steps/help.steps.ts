import type { DataTable } from "playwright-bdd";
import { Step } from "./fixtures";
import {
  expandHelpQuestion,
  expectEveryTermsParagraph,
  expectTermsHeadings,
  openHelpPage,
  openTermsPage,
} from "./help";

// Generic steps: the feature chains them after a When as well as in Then position.
Step("I open the help page", async ({ page }) => {
  await openHelpPage(page);
});

Step("I open the terms page", async ({ page }) => {
  await openTermsPage(page);
});

Step("I expand the help question {string}", async ({ page }, question: string) => {
  await expandHelpQuestion(page, question);
});

Step("the terms page lists these headings in order:", async ({ page }, table: DataTable) => {
  await expectTermsHeadings(
    page,
    table.hashes().map((row) => row["heading"] ?? ""),
  );
});

Step("every terms heading is followed by a paragraph", async ({ page }) => {
  await expectEveryTermsParagraph(page);
});
