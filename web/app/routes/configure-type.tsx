import { Link, useActionData, useLoaderData } from "react-router";
import { saveTypes, typePage } from "../server/configure.server";
import { TypeForm } from "../ui/items";
import type { TypeView } from "../view-models";

export function loader({ request }: { request: Request }): TypeView {
  return typePage(request);
}

export function action({ request }: { request: Request }) {
  return saveTypes(request);
}

export default function ConfigureType() {
  const page = useLoaderData<TypeView>();
  const posted = useActionData() as { error?: string } | undefined;
  if (page.blocked) {
    return <AlreadySubscribed page={page} />;
  }
  return <TypeForm options={page.options} error={posted?.error} />;
}

function AlreadySubscribed({ page }: { page: TypeView & { blocked: true } }) {
  return (
    <main>
      <p>{page.message}</p>
      <Link to={page.changeHref}>{page.changeLabel}</Link>
    </main>
  );
}
