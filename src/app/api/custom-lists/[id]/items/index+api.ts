// /api/custom-lists/:id/items — POST: adiciona um anime no fim. PUT: grava a nova ordem ({ itemIds }).
import { handle, readJson } from "@/features/custom-lists/http";
import { addItem, getList, parseId, parseNewItem, parseOrder, reorderItems } from "@/features/custom-lists/server";
import { requireUser } from "@/lib/server/auth";

export function POST(request: Request, { id }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    return Response.json(await addItem(user.id, parseId(id), parseNewItem(await readJson(request))));
  });
}

export function PUT(request: Request, { id }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    const listId = parseId(id);
    await reorderItems(user.id, listId, parseOrder(await readJson(request)));
    return Response.json(await getList(user.id, listId));
  });
}
