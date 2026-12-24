import { setCatalogueSeam } from "../server/seams.server";

export function action({ request }: { request: Request }) {
  return setCatalogueSeam(request);
}
