import { useLoaderData } from "react-router";
import { observePage } from "../server/read.server";
import type { ObserveRow, ObserveView } from "../view-models";

export function loader({ request }: { request: Request }): ObserveView {
  return observePage(request);
}

export default function Observe() {
  const page = useLoaderData<ObserveView>();
  return (
    <dl>
      {page.rows.map((row) => (
        <ObservePair key={row.label} row={row} />
      ))}
    </dl>
  );
}

function ObservePair({ row }: { row: ObserveRow }) {
  return (
    <>
      <dt>{row.label}</dt>
      <dd>{row.value}</dd>
    </>
  );
}
