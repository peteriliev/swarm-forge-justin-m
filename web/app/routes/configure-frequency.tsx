import { MONTHLY_LABEL } from "../copy";
import { prepareStep, saveFrequency } from "../server/configure.server";
import { ContinueForm } from "../ui/forms";

export function loader({ request }: { request: Request }) {
  return prepareStep(request);
}

export function action({ request }: { request: Request }) {
  return saveFrequency(request);
}

export default function ConfigureFrequency() {
  return (
    <main>
      <p>{MONTHLY_LABEL}</p>
      <ContinueForm />
    </main>
  );
}
