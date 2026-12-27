import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ADULT_NOTICE, PRODUCT_NAME } from "../../app/copy";
import { Shell } from "../../app/ui/shell";

function render(): string {
  return renderToStaticMarkup(createElement(Shell, null, createElement("h1", null, "Body")));
}

describe("Shell", () => {
  it("makes the skip link the first element and points it at #main", () => {
    const html = render();
    expect(html).toMatch(/^<a [^>]*href="#main"[^>]*>Skip to main content<\/a>/);
  });

  it("wraps the page in exactly one main region with id main", () => {
    const html = render();
    expect(html.match(/<main/g)).toHaveLength(1);
    expect(html).toMatch(/<main[^>]* id="main"[^>]*><h1>Body<\/h1><\/main>/);
  });

  it("shows the IQOS wordmark and the product name in the header", () => {
    const header = render().match(/<header.*<\/header>/s)?.[0] ?? "";
    expect(header).toContain("IQOS");
    expect(header).toContain(PRODUCT_NAME);
  });

  it("puts the adult notice in the footer after the main region", () => {
    const html = render();
    expect(html).toMatch(new RegExp(`</main><footer[^>]*><p[^>]*>${ADULT_NOTICE}</p></footer>$`));
  });

  it("orders skip link, header, main, footer", () => {
    const html = render();
    const order = ["Skip to main", "<header", "<main", "<footer"].map((s) => html.indexOf(s));
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(order.every((i) => i >= 0)).toBe(true);
  });
});
