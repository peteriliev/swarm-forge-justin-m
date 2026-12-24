import { useLoaderData } from "react-router";
import { frequencyPage, saveFrequency } from "../server/configure.server";
import { ContinueForm } from "../ui/forms";
import type { FrequencyOption, FrequencyView } from "../view-models";

export function loader({ request }: { request: Request }): FrequencyView {
  return frequencyPage(request);
}

export function action({ request }: { request: Request }) {
  return saveFrequency(request);
}

export default function ConfigureFrequency() {
  const page = useLoaderData<FrequencyView>();
  return (
    <main>
      <ContinueForm>
        <FrequencyRadios options={page.options} />
      </ContinueForm>
    </main>
  );
}

function FrequencyRadios({ options }: { options: FrequencyOption[] }) {
  return (
    <>
      {options.map((option) => (
        <FrequencyRadio key={option.value} option={option} />
      ))}
    </>
  );
}

function FrequencyRadio({ option }: { option: FrequencyOption }) {
  return (
    <p>
      <input
        id={option.value}
        name="frequency"
        type="radio"
        value={option.value}
        defaultChecked={option.checked}
      />
      <label htmlFor={option.value}>
        {option.label} <span>{option.hint}</span>
      </label>
    </p>
  );
}
