// Tratamento comum das rotas /api/custom-lists: banco ausente, token, erros de validação.
import { BadRequest, NotFound } from "./server";

export async function handle(run: () => Promise<Response>): Promise<Response> {
  try {
    if (!process.env.DATABASE_URL) return Response.json({ error: "Banco não configurado" }, { status: 503 });
    return await run();
  } catch (e) {
    if (e instanceof Response) return e;
    if (e instanceof BadRequest) return Response.json({ error: e.message }, { status: 400 });
    if (e instanceof NotFound) return Response.json({ error: e.message }, { status: 404 });
    console.error(e);
    return Response.json({ error: "Erro ao acessar as listas" }, { status: 500 });
  }
}

export async function readJson(request: Request): Promise<unknown> {
  return request.json().catch(() => null);
}
