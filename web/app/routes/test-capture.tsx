import { setCaptureSeam } from "../server/seams.server";

export function action({ request }: { request: Request }) {
  return setCaptureSeam(request);
}
