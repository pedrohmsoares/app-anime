// Autenticação das rotas de API (+api.ts). Use só no servidor.
// O app manda o token do AniList em "Authorization: Bearer ..."; aqui ele é
// confirmado na query Viewer do AniList. O resultado fica num cache curto em
// memória para não gastar o limite de requisições do AniList a cada chamada.
import { AniListError, fetchViewer, type Viewer } from "@/lib/anilist/client";

const TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 500;
const cache = new Map<string, { viewer: Viewer; expiresAt: number }>();

/**
 * Devolve o usuário dono do token. Se faltar token ou ele for inválido, lança
 * uma Response pronta (401 ou 502). Nas rotas:
 *
 *   try { const user = await requireUser(request); ... }
 *   catch (e) { if (e instanceof Response) return e; throw e; }
 */
export async function requireUser(request: Request): Promise<Viewer> {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
  if (!token) throw Response.json({ error: "Token ausente" }, { status: 401 });

  const now = Date.now();
  const hit = cache.get(token);
  if (hit && hit.expiresAt > now) return hit.viewer;

  try {
    const viewer = await fetchViewer(token);
    cache.set(token, { viewer, expiresAt: now + TTL_MS });
    if (cache.size > MAX_ENTRIES) {
      const oldest = cache.keys().next().value;
      if (oldest !== undefined) cache.delete(oldest);
    }
    return viewer;
  } catch (e) {
    const status = e instanceof AniListError && e.status < 500 ? 401 : 502;
    throw Response.json({ error: "Token inválido no AniList" }, { status });
  }
}
