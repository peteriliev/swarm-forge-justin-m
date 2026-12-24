import { useLoaderData } from "react-router";
import { editedPage } from "../server/edit.server";
import { EditedSummary } from "../ui/summary";
import type { EditedView } from "../view-models";

export function loader({ request }: { request: Request }): EditedView {
  return editedPage(request);
}

export default function EditConfirmation() {
  return <EditedSummary page={useLoaderData<EditedView>()} />;
}
