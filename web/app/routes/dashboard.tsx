import { Link, useLoaderData } from "react-router";
import { CHANGE_LINK, DETAILS_LINK, EDIT_LINK, HISTORY_LINK, REACTIVATE_ONHOLD_LINK, RESUME_BUTTON, RESCHEDULE_LINK } from "../copy";
import { TextLines } from "../ui/address";
import { FieldError, OptionalLink } from "../ui/forms";
import { dashboardPage } from "../server/read.server";
import { Following, OrderLines, PriceBreakdown } from "../ui/summary";
import type { DashboardView, EmptyDashboardView, FilledDashboardView, IdleDashboardView } from "../view-models";

export function loader({ request }: { request: Request }): DashboardView {
  return dashboardPage(request);
}

export default function Dashboard() {
  const page = useLoaderData<DashboardView>();
  if (page.empty) {
    return <EmptyDashboard page={page} />;
  }
  if (page.idle) {
    return <IdleDashboard page={page} />;
  }
  return <FilledDashboard page={page} />;
}

function EmptyDashboard({ page }: { page: EmptyDashboardView }) {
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

function FilledDashboard({ page }: { page: FilledDashboardView }) {
  return (
    <main>
      <h1>{page.heading}</h1>
      <p>{page.status}</p>
      <OptionalLink href={page.rescheduleHref} label={RESCHEDULE_LINK} />
      <OptionalLink href={page.editHref} label={EDIT_LINK} />
      <OptionalLink href={page.changeHref} label={CHANGE_LINK} />
      <OptionalLink href={page.detailsHref} label={DETAILS_LINK} />
      <OptionalLink href={page.historyHref} label={HISTORY_LINK} />
      <ResumeForm href={page.resumeHref} />
      <OptionalLink href={page.reactivateHref} label={REACTIVATE_ONHOLD_LINK} />
      <p>{page.orderStatusLabel}</p>
      <FieldError message={page.cardWarning} />
      <TextLines lines={page.paymentLines} />
      <TextLines lines={page.notices} />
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

function IdleDashboard({ page }: { page: IdleDashboardView }) {
  return (
    <main>
      <h1>{page.heading}</h1>
      <p>{page.status}</p>
      <Link to={page.detailsHref}>{DETAILS_LINK}</Link>
      <OptionalLink href={page.historyHref} label={HISTORY_LINK} />
      <ResumeForm href={page.resumeHref} />
      <OptionalLink href={page.reactivateHref} label={page.reactivateLabel} />
      <p>{page.frequencyLabel}</p>
      <TextLines lines={page.orderLines} />
      <p>{page.message}</p>
    </main>
  );
}

function ResumeForm({ href }: { href?: string }) {
  if (!href) {
    return null;
  }
  return (
    <form method="post" action={href}>
      <button type="submit">{RESUME_BUTTON}</button>
    </form>
  );
}
