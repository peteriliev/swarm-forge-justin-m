import { CONTINUE_LABEL } from "../copy";
import { changeItemsPage, saveChangeItems } from "../server/change.server";
import { itemsRoute } from "../ui/items";
import type { ItemsView } from "../view-models";

export function loader({ request }: { request: Request }): ItemsView {
  return changeItemsPage(request);
}

export function action({ request }: { request: Request }) {
  return saveChangeItems(request);
}

export default itemsRoute(CONTINUE_LABEL);
