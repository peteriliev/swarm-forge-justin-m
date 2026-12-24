import { AMBER_LABEL, AMBER_QUANTITY_LABEL } from "../copy";
import { prepareStep, saveItems } from "../server/configure.server";
import { ContinueForm } from "../ui/forms";

export function loader({ request }: { request: Request }) {
  return prepareStep(request);
}

export function action({ request }: { request: Request }) {
  return saveItems(request);
}

export default function ConfigureItems() {
  return (
    <main>
      <p>{AMBER_LABEL}</p>
      <p>{AMBER_QUANTITY_LABEL}</p>
      <ContinueForm />
    </main>
  );
}
