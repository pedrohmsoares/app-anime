// /api/custom-lists/:id/items/:itemId — PATCH: comentário do anime. DELETE: tira da lista.
import { handle, readJson } from "@/features/custom-lists/http";
import { parseId, parseNote, removeItem, updateItemNote } from "@/features/custom-lists/server";
import { requireUser } from "@/lib/server/auth";

export function PATCH(request: Request, { id, itemId }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    await updateItemNote(user.id, parseId(id), parseId(itemId), parseNote(await readJson(request)));
    return Response.json({ ok: true });
  });
}

export function DELETE(request: Request, { id, itemId }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    await removeItem(user.id, parseId(id), parseId(itemId));
    return Response.json({ ok: true });
  });
}
