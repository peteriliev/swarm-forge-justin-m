import { useLoaderData } from "react-router";
import { openDate, saveDate } from "../server/configure.server";
import { ContinueForm } from "../ui/forms";
import { Following } from "../ui/summary";
import type { DateView } from "../view-models";

export function loader({ request }: { request: Request }): DateView | Response {
  return openDate(request);
}

export function action({ request }: { request: Request }) {
  return saveDate(request);
}

export default function ConfigureDate() {
  const date = useLoaderData<DateView>();
  return (
    <main>
      <p>{date.startLabel}</p>
      <p>{date.windowLabel}</p>
      <p>{date.laterLabel}</p>
      <Following following={date.following} />
      <ContinueForm />
    </main>
  );
}
