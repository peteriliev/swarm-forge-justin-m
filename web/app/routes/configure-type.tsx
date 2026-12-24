import { Link, useLoaderData } from "react-router";
import { HEETS_LABEL } from "../copy";
import { saveProduct, typePage } from "../server/configure.server";
import { ContinueForm } from "../ui/forms";
import type { TypeView } from "../view-models";

export function loader({ request }: { request: Request }): TypeView {
  return typePage(request);
}

export function action({ request }: { request: Request }) {
  return saveProduct(request);
}

export default function ConfigureType() {
  const page = useLoaderData<TypeView>();
  if (page.blocked) {
    return <AlreadySubscribed page={page} />;
  }
  return (
    <main>
      <p>{HEETS_LABEL}</p>
      <ContinueForm />
    </main>
  );
}

function AlreadySubscribed({ page }: { page: TypeView & { blocked: true } }) {
  return (
    <main>
      <p>{page.message}</p>
      <Link to={page.changeHref}>{page.changeLabel}</Link>
    </main>
  );
}
