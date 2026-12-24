import { useActionData, useLoaderData } from "react-router";
import { editTypePage, saveEditTypes } from "../server/edit.server";
import { TypeForm } from "../ui/items";
import type { TypeView } from "../view-models";

export function loader({ request }: { request: Request }): TypeView {
  return editTypePage(request);
}

export function action({ request }: { request: Request }) {
  return saveEditTypes(request);
}

export default function EditType() {
  const page = useLoaderData<TypeView>();
  const posted = useActionData() as { error?: string } | undefined;
  return <TypeForm options={page.blocked ? [] : page.options} error={posted?.error} />;
}
