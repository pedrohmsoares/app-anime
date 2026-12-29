// /api/arcs/:mediaId — mapa de sagas e arcos do usuário para um anime do AniList.
// GET lê (o mapa do anime ou um mapa que tenha trechos nele), PUT grava o mapa inteiro, DELETE apaga.
import { BadRequest, deleteMap, loadMapForMedia, parseDraft, saveMap } from "@/features/arcs/server";
import { requireUser } from "@/lib/server/auth";

async function handle(run: () => Promise<Response>) {
  try {
    if (!process.env.DATABASE_URL) return Response.json({ error: "Banco não configurado" }, { status: 503 });
    return await run();
  } catch (e) {
    if (e instanceof Response) return e;
    if (e instanceof BadRequest) return Response.json({ error: e.message }, { status: 400 });
    console.error(e);
    return Response.json({ error: "Erro ao acessar os arcos" }, { status: 500 });
  }
}

function parseMediaId(raw: string | undefined) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new BadRequest("Anime inválido");
  return id;
}

export function GET(request: Request, { mediaId }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    return Response.json(await loadMapForMedia(user.id, parseMediaId(mediaId)));
  });
}

export function PUT(request: Request, { mediaId }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    const body = await request.json().catch(() => null);
    const draft = parseDraft(body, parseMediaId(mediaId));
    return Response.json(await saveMap(user, draft));
  });
}

export function DELETE(request: Request, { mediaId }: Record<string, string>) {
  return handle(async () => {
    const user = await requireUser(request);
    await deleteMap(user.id, parseMediaId(mediaId));
    return Response.json({ ok: true });
  });
}
