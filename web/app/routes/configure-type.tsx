import { Link, useActionData, useLoaderData } from "react-router";
import { saveTypes, typePage } from "../server/configure.server";
import { ContinueForm, FieldError } from "../ui/forms";
import type { TypeOption, TypeView } from "../view-models";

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
  return (
    <main>
      <ContinueForm>
        {page.options.map((option) => (
          <TypeBox key={option.label} option={option} />
        ))}
        <FieldError message={posted?.error} />
      </ContinueForm>
    </main>
  );
}

function TypeBox({ option }: { option: TypeOption }) {
  return (
    <p>
      <input id={option.label} name="type" type="checkbox" value={option.label} defaultChecked={option.checked} />
      <label htmlFor={option.label}>{option.label}</label>
    </p>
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
