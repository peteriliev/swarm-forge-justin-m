import { resumeRedirect, saveResume } from "../server/pause.server";

export function loader() {
  return resumeRedirect();
}

export function action({ request }: { request: Request }) {
  return saveResume(request);
}

export default function Resume() {
  return null;
}
