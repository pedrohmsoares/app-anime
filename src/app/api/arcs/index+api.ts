// /api/arcs — todos os mapas de sagas e arcos do usuário, com as notas (Início e tela Arcos).
import { listMaps } from "@/features/arcs/server";
import { requireUser } from "@/lib/server/auth";

export async function GET(request: Request) {
  try {
    if (!process.env.DATABASE_URL) return Response.json({ error: "Banco não configurado" }, { status: 503 });
    const user = await requireUser(request);
    return Response.json({ maps: await listMaps(user.id) });
  } catch (e) {
    if (e instanceof Response) return e;
    console.error(e);
    return Response.json({ error: "Erro ao acessar os arcos" }, { status: 500 });
  }
}
