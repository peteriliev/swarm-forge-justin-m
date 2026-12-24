import { setStatus } from "../server/seams.server";

export function action({ request }: { request: Request }) {
  return setStatus(request);
}
