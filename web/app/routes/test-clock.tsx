import { setClock } from "../server/seams.server";

export function action({ request }: { request: Request }) {
  return setClock(request);
}
