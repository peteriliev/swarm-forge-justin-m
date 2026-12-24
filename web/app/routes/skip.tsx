import { useActionData, useLoaderData } from "react-router";
import { saveSkip, skipPage } from "../server/skip.server";
import { FieldError } from "../ui/forms";
import type { SkipOption, SkipView } from "../view-models";

export function loader({ request }: { request: Request }): SkipView {
  return skipPage(request);
}

export function action({ request }: { request: Request }) {
  return saveSkip(request);
}

export default function Skip() {
  const page = useLoaderData<SkipView>();
  const posted = useActionData() as { error?: string } | undefined;
  if (page.kind === "locked") {
    return (
      <main>
        <p>{page.message}</p>
      </main>
    );
  }
  if (page.kind === "exhausted") {
    return (
      <main>
        {page.notes.map((note) => (
          <p key={note}>{note}</p>
        ))}
      </main>
    );
  }
  return (
    <main>
      <Choices page={page} error={posted?.error} />
    </main>
  );
}

function Choices({ page, error }: { page: SkipView & { kind: "choices" }; error?: string }) {
  return (
    <form method="post">
      <FieldError message={page.warning} />
      {page.options.map((option) => (
        <SkipRadio key={option.value} option={option} />
      ))}
      <FieldError message={error} />
      <button type="submit">{page.buttonLabel}</button>
    </form>
  );
}

function SkipRadio({ option }: { option: SkipOption }) {
  return (
    <p>
      <input id={option.value} name="length" type="radio" value={option.value} />
      <label htmlFor={option.value}>{option.label}</label>
    </p>
  );
}
