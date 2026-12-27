import type { ReactNode } from "react";
import { ADULT_NOTICE, MAIN_ID, PRODUCT_NAME, SKIP_TO_MAIN, WORDMARK } from "../copy";
import styles from "./shell.module.css";

/** Skip link, header, the one main region, and footer. Shown on every document, including the error page. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <>
      <a className={styles.skip} href={`#${MAIN_ID}`}>
        {SKIP_TO_MAIN}
      </a>
      <header className={styles.header}>
        <p className={styles.wordmark}>{WORDMARK}</p>
        <p className={styles.product}>{PRODUCT_NAME}</p>
      </header>
      <main id={MAIN_ID} className={styles.main}>
        {children}
      </main>
      <footer className={styles.footer}>
        <p>{ADULT_NOTICE}</p>
      </footer>
    </>
  );
}
