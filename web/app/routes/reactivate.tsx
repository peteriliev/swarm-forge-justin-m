import { startReactivation } from "../server/reactivate.server";

export function loader({ request }: { request: Request }) {
  return startReactivation(request);
}

export default function Reactivate() {
  return null;
}
