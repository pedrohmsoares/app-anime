// /api/custom-lists — GET: suas listas personalizadas. POST: cria uma lista.
import { handle, readJson } from "@/features/custom-lists/http";
import { createList, listLists, parseListInput } from "@/features/custom-lists/server";
import { requireUser } from "@/lib/server/auth";

export function GET(request: Request) {
  return handle(async () => {
    const user = await requireUser(request);
    return Response.json({ lists: await listLists(user.id) });
  });
}

export function POST(request: Request) {
  return handle(async () => {
    const user = await requireUser(request);
    const input = parseListInput(await readJson(request));
    return Response.json(await createList(user, input), { status: 201 });
  });
}
