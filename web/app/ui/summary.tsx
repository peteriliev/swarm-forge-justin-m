import {
  COMMITMENT_PRICE,
  SHIPPING_LABEL,
  STANDARD_PRICE,
  SUBTOTAL_LABEL,
  TAX_LABEL,
  TOTAL_LABEL,
} from "../copy";
import type { ReactNode } from "react";
import { Link } from "react-router";
import type { EditedView, FollowingView, LineView, PriceView, RescheduledView } from "../view-models";

/** Renders the standing order lines. */
export function OrderLines({ lines }: { lines: LineView[] }) {
  return (
    <ul>
      {lines.map((line) => (
        <LineItem key={line.label} line={line} />
      ))}
    </ul>
  );
}

/** Renders the estimate labels and amounts. */
export function PriceBreakdown({
  prices,
  showTotal = true,
}: {
  prices: PriceView;
  showTotal?: boolean;
}) {
  return (
    <dl>
      <PriceRow label={STANDARD_PRICE} value={prices.standard} />
      <PriceRow label={COMMITMENT_PRICE} value={prices.commitment} />
      <PriceRow label={SUBTOTAL_LABEL} value={prices.subtotal} />
      <PriceRow label={TAX_LABEL} value={prices.tax} />
      <PriceRow label={SHIPPING_LABEL} value={prices.shipping} />
      {showTotal && <PriceRow label={TOTAL_LABEL} value={prices.total} />}
    </dl>
  );
}

function LineItem({ line }: { line: LineView }) {
  return (
    <li>
      <span>{line.label}</span> <span>{line.quantityLabel}</span>
      <LinePrice label={line.priceLabel} />
    </li>
  );
}

function LinePrice({ label }: { label?: string }) {
  if (!label) {
    return null;
  }
  return <span> {label}</span>;
}

function PriceRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  );
}

/** Renders the following window and cut-off, or nothing for a monthly order. */
export function Following({ following }: { following?: FollowingView }) {
  if (!following) {
    return null;
  }
  return (
    <>
      <p>{following.windowLabel}</p>
      <p>{following.cutoffLabel}</p>
    </>
  );
}

/** Renders a sentence, the revised window and cut-off, and the dashboard link. */
export function RevisedDates({ page }: { page: RescheduledView }) {
  return (
    <main>
      <p>{page.sentence}</p>
      <p>{page.windowLabel}</p>
      <p>{page.cutoffLabel}</p>
      <Link to={page.dashboardHref}>{page.dashboardLabel}</Link>
    </main>
  );
}

/** Renders the changed standard order: its lines, the estimate, and the dashboard link. */
export function EditedSummary({ page }: { page: EditedView }) {
  return (
    <main>
      <p>{page.sentence}</p>
      <OrderLines lines={page.lines} />
      <PriceBreakdown prices={page.prices} />
      <Link to={page.dashboardHref}>{page.dashboardLabel}</Link>
    </main>
  );
}

/** A confirmation page: optional heading, the sentence, the details, and the dashboard link. */
export function Confirmed(props: {
  heading?: string;
  sentence: string;
  dashboardHref: string;
  dashboardLabel: string;
  children: ReactNode;
}) {
  return (
    <main>
      {props.heading ? <h1>{props.heading}</h1> : null}
      <p>{props.sentence}</p>
      {props.children}
      <Link to={props.dashboardHref}>{props.dashboardLabel}</Link>
    </main>
  );
}
