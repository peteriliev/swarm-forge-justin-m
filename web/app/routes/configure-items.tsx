import { CONTINUE_LABEL } from "../copy";
import { itemsPage, saveItems } from "../server/configure.server";
import { itemsRoute } from "../ui/items";
import type { ItemsView } from "../view-models";

export function loader({ request }: { request: Request }): ItemsView {
  return itemsPage(request);
}

export function action({ request }: { request: Request }) {
  return saveItems(request);
}

export default itemsRoute(CONTINUE_LABEL);
