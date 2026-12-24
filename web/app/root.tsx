import type { ReactNode } from "react";
import { Links, Meta, Outlet } from "react-router";
import { GENERIC_ERROR, PRODUCT_NAME } from "./copy";
import { Shell } from "./ui/shell";

/** Document shell. Scripts are omitted so the HTML has no asset payload. */
export function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-GB">
      <head>
        <meta charSet="utf-8" />
        <link rel="icon" href="/favicon.ico" type="image/x-icon" />
        <title>{PRODUCT_NAME}</title>
        <Meta />
        <Links />
      </head>
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}

export default function App() {
  return <Outlet />;
}

/** Generic failure page. The response has no message and no stack. */
export function ErrorBoundary() {
  const errorId = `err-${crypto.randomUUID()}`;
  console.log(JSON.stringify({ errorId }));
  return (
    <main>
      <h1>{GENERIC_ERROR}</h1>
      <p>{errorId}</p>
    </main>
  );
}
