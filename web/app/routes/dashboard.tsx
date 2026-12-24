import { Link, useLoaderData } from "react-router";
import { RESCHEDULE_LINK } from "../copy";
import { dashboardPage } from "../server/read.server";
import { Following, OrderLines, PriceBreakdown } from "../ui/summary";
import type { DashboardView } from "../view-models";

export function loader({ request }: { request: Request }): DashboardView {
  return dashboardPage(request);
}

export default function Dashboard() {
  const page = useLoaderData<DashboardView>();
  if (page.empty) {
    return <EmptyDashboard page={page} />;
  }
  return <FilledDashboard page={page} />;
}

function EmptyDashboard({ page }: { page: DashboardView & { empty: true } }) {
  return (
    <main>
      <h1>{page.heading}</h1>
      <p>{page.message}</p>
      <section>
        <h2>{page.promoHeading}</h2>
        <Link to={page.promoHref}>{page.promoLabel}</Link>
      </section>
    </main>
  );
}

function FilledDashboard({ page }: { page: DashboardView & { empty: false } }) {
  return (
    <main>
      <h1>{page.heading}</h1>
      <p>{page.status}</p>
      <RescheduleLink href={page.rescheduleHref} />
      <p>{page.orderStatusLabel}</p>
      {page.paymentLines.map((line) => (
        <p key={line}>{line}</p>
      ))}
      {page.notices.map((notice) => (
        <p key={notice}>{notice}</p>
      ))}
      <p>{page.reference}</p>
      <p>{page.frequencyLabel}</p>
      <p>{page.windowLabel}</p>
      <p>{page.cutoffLabel}</p>
      <Following following={page.following} />
      <OrderLines lines={page.lines} />
      <PriceBreakdown prices={page.prices} showTotal={page.showTotal} />
    </main>
  );
}

function RescheduleLink({ href }: { href?: string }) {
  if (!href) {
    return null;
  }
  return <Link to={href}>{RESCHEDULE_LINK}</Link>;
}
