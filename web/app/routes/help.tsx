import { Link, useLoaderData } from "react-router";
import { CANCEL_LINK, HELP_HEADING, SUPPORT_LINK, TERMS_PAGE_LINK } from "../copy";
import { HELP_SECTIONS, type HelpQuestion, type HelpSection } from "../help-content";
import { helpPage } from "../server/help.server";
import { OptionalLink } from "../ui/forms";
import type { HelpView } from "../view-models";

export function loader({ request }: { request: Request }): HelpView {
  return helpPage(request);
}

export default function Help() {
  const page = useLoaderData<HelpView>();
  return (
    <main>
      <h1>{HELP_HEADING}</h1>
      {HELP_SECTIONS.map((section) => (
        <Section key={section.heading} section={section} />
      ))}
      <OptionalLink href={page.cancelHref} label={CANCEL_LINK} />
      <Link to="/terms">{TERMS_PAGE_LINK}</Link>
      <Link to="/support">{SUPPORT_LINK}</Link>
    </main>
  );
}

function Section({ section }: { section: HelpSection }) {
  return (
    <section>
      <h2>{section.heading}</h2>
      {section.questions.map((item) => (
        <Question key={item.question} item={item} />
      ))}
    </section>
  );
}

function Question({ item }: { item: HelpQuestion }) {
  return (
    <details>
      <summary>{item.question}</summary>
      {item.answer.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </details>
  );
}
