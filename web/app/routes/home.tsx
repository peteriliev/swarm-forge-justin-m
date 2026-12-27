import { useLoaderData } from "react-router";
import {
  DEFAULT_FIXTURE_CUSTOMER,
  FIXTURE_BUTTON,
  FIXTURE_LABEL,
  FIXTURE_PROMPT,
  PRODUCT_NAME,
  PROMISE,
  SETUP_LINK,
} from "../copy";
import { prepare } from "../server/configure.server";
import { showFixturePrompt } from "../server/http.server";
import type { HomeView } from "../view-models";
import { Button, ButtonLink } from "../ui/button";

const FIXTURE_ACTION = "/__test/fixture";
const CUSTOMER_FIELD = "customerId";
const NEXT_FIELD = "next";
const NEXT_HOME = "/";

export function loader({ request }: { request: Request }): HomeView {
  prepare();
  return { showFixture: showFixturePrompt(request) };
}

export default function Home() {
  const page = useLoaderData<HomeView>();
  return (
    <>
      <h1>{PRODUCT_NAME}</h1>
      <p>{PROMISE}</p>
      <ButtonLink to="/configure/type">{SETUP_LINK}</ButtonLink>
      <FixturePrompt show={page.showFixture} />
    </>
  );
}

function FixturePrompt({ show }: { show: boolean }) {
  if (!show) {
    return null;
  }
  return (
    <form method="post" action={FIXTURE_ACTION}>
      <p>{FIXTURE_PROMPT}</p>
      <label htmlFor={CUSTOMER_FIELD}>{FIXTURE_LABEL}</label>
      <input
        id={CUSTOMER_FIELD}
        name={CUSTOMER_FIELD}
        type="text"
        defaultValue={DEFAULT_FIXTURE_CUSTOMER}
      />
      <input type="hidden" name={NEXT_FIELD} value={NEXT_HOME} />
      <Button>{FIXTURE_BUTTON}</Button>
    </form>
  );
}
