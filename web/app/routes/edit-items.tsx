import { SAVE_CHANGES } from "../copy";
import { editItemsPage, saveEditItems } from "../server/edit.server";
import { itemsRoute } from "../ui/items";
import type { ItemsView } from "../view-models";

export function loader({ request }: { request: Request }): ItemsView {
  return editItemsPage(request);
}

export function action({ request }: { request: Request }) {
  return saveEditItems(request);
}

export default itemsRoute(SAVE_CHANGES);
