import { setFixture } from "../server/seams.server";

export function action({ request }: { request: Request }) {
  return setFixture(request);
}
