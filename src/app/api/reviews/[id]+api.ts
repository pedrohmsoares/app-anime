// /api/reviews/:id — uma resenha sua. GET lê, PATCH salva (rascunho ou publicada), DELETE apaga.
import { deleteReview, getReview, handle, parseDraft, updateReview } from "@/features/reviews/server";
import { requireUser } from "@/lib/server/auth";

export function GET(request: Request, { id }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    return Response.json({ review: await getReview(user.id, id) });
  });
}

export function PATCH(request: Request, { id }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    const draft = parseDraft(await request.json().catch(() => null));
    return Response.json({ review: await updateReview(user, id, draft) });
  });
}

export function DELETE(request: Request, { id }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    await deleteReview(user.id, id);
    return Response.json({ ok: true });
  });
}
