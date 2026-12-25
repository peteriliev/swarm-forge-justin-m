import { TERMS_HEADING } from "../copy";
import { TERMS_VERSION } from "../domain/market";
import { TERMS_SECTIONS } from "../terms-content";

export function loader() {
  return null;
}

export default function Terms() {
  return (
    <main>
      <h1>{TERMS_HEADING}</h1>
      <p>{TERMS_VERSION}</p>
      <ol>
        {TERMS_SECTIONS.map((section) => (
          <li key={section.heading}>
            <h2>{section.heading}</h2>
            <p>{section.paragraph}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}
