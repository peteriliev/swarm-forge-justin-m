import { Link } from "react-router";
import { BACK_TO_DASHBOARD, SUPPORT_MESSAGE } from "../copy";

export function loader() {
  return null;
}

export default function Support() {
  return (
    <main>
      <p>{SUPPORT_MESSAGE}</p>
      <Link to="/dashboard">{BACK_TO_DASHBOARD}</Link>
    </main>
  );
}
