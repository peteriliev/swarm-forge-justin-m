import type { ReactNode } from "react";
import { Link } from "react-router";
import styles from "./button.module.css";

/** The primary action: full-width, charcoal, uppercase. Text stays in source case. */
export function Button(props: { children: ReactNode; name?: string; value?: string }) {
  return (
    <button type="submit" className={styles.button} name={props.name} value={props.value}>
      {props.children}
    </button>
  );
}

/** A link that looks like the primary button. */
export function ButtonLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className={styles.button}>
      {children}
    </Link>
  );
}
