import { deliveryEventSeam } from "../server/seams.server";

export function action({ request }: { request: Request }) {
  return deliveryEventSeam(request);
}
