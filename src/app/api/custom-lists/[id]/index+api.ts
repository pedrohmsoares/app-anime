// /api/custom-lists/:id — GET: a lista com os animes. PATCH: nome, descrição, ranqueada. DELETE: apaga.
import { handle, readJson } from "@/features/custom-lists/http";
import { deleteList, getList, parseId, parseListInput, updateList } from "@/features/custom-lists/server";
import { requireUser } from "@/lib/server/auth";

export function GET(request: Request, { id }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    return Response.json(await getList(user.id, parseId(id)));
  });
}

export function PATCH(request: Request, { id }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    const listId = parseId(id);
    await updateList(user.id, listId, parseListInput(await readJson(request)));
    return Response.json(await getList(user.id, listId));
  });
}

export function DELETE(request: Request, { id }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    await deleteList(user.id, parseId(id));
    return Response.json({ ok: true });
  });
}
