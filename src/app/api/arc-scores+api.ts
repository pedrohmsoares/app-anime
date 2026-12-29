// PUT /api/arc-scores — nota de um arco ou saga. Corpo: { arcId } ou { sagaId }, e score (0 a 10, ou null para tirar).
import { BadRequest, saveScore } from "@/features/arcs/server";
import { requireUser } from "@/lib/server/auth";

export async function PUT(request: Request) {
  try {
    if (!process.env.DATABASE_URL) return Response.json({ error: "Banco não configurado" }, { status: 503 });
    const user = await requireUser(request);
    const body = (await request.json().catch(() => null)) as {
      arcId?: string;
      sagaId?: string;
      score?: number | null;
    } | null;
    if (!body) throw new BadRequest("Corpo inválido");
    await saveScore(user, { arcId: body.arcId, sagaId: body.sagaId }, body.score ?? null);
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof Response) return e;
    if (e instanceof BadRequest) return Response.json({ error: e.message }, { status: 400 });
    console.error(e);
    return Response.json({ error: "Erro ao salvar a nota" }, { status: 500 });
  }
}
