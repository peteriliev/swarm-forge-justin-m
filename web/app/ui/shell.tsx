import type { ReactNode } from "react";
import { ADULT_NOTICE, PRODUCT_NAME } from "../copy";

/** Header and footer shown on every document, including the error page. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <header>
        <p>{PRODUCT_NAME}</p>
      </header>
      {children}
      <footer>
        <p>{ADULT_NOTICE}</p>
      </footer>
    </>
  );
}
