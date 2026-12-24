import { useLoaderData } from "react-router";
import { changeFrequencyPage, saveChangeFrequency } from "../server/change.server";
import { FrequencyForm } from "../ui/items";
import type { FrequencyView } from "../view-models";

export function loader({ request }: { request: Request }): FrequencyView {
  return changeFrequencyPage(request);
}

export function action({ request }: { request: Request }) {
  return saveChangeFrequency(request);
}

export default function ChangeFrequency() {
  return <FrequencyForm options={useLoaderData<FrequencyView>().options} />;
}
