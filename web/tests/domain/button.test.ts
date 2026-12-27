import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createRoutesStub } from "react-router";
import { describe, expect, it } from "vitest";
import { Button, ButtonLink } from "../../app/ui/button";

describe("Button", () => {
  it("renders a submit button with its text unchanged and a class", () => {
    const html = renderToStaticMarkup(createElement(Button, null, "Continue"));
    expect(html).toMatch(/^<button type="submit" class="[^"]+">Continue<\/button>$/);
  });

  it("passes name and value through for intent buttons", () => {
    const html = renderToStaticMarkup(createElement(Button, { name: "intent", value: "update", children: "Update" }));
    expect(html).toContain('name="intent"');
    expect(html).toContain('value="update"');
  });

  it("renders a link with the same class as the button", () => {
    const Stub = createRoutesStub([{ path: "/", Component: () => createElement(ButtonLink, { to: "/next", children: "Go" }) }]);
    const html = renderToStaticMarkup(createElement(Stub));
    const buttonClass = renderToStaticMarkup(createElement(Button, null, "x")).match(/class="([^"]+)"/)?.[1];
    expect(html).toContain('href="/next"');
    expect(html).toContain(`class="${buttonClass}"`);
  });
});
