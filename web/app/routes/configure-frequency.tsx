import { useLoaderData } from "react-router";
import { frequencyPage, saveFrequency } from "../server/configure.server";
import { FrequencyForm } from "../ui/items";
import type { FrequencyView } from "../view-models";

export function loader({ request }: { request: Request }): FrequencyView {
  return frequencyPage(request);
}

export function action({ request }: { request: Request }) {
  return saveFrequency(request);
}

export default function ConfigureFrequency() {
  return <FrequencyForm options={useLoaderData<FrequencyView>().options} />;
}
