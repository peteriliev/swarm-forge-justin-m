import { setStockSeam } from "../server/seams.server";

export function action({ request }: { request: Request }) {
  return setStockSeam(request);
}
