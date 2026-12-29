// POST /api/me — confirma o token no AniList e registra o usuário no banco.
// O id do usuário vem sempre do AniList, nunca do app, para ninguém se passar por outro.
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { AniListError, fetchViewer } from "@/lib/anilist/client";

export async function POST(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ error: "Token ausente" }, { status: 401 });

  let viewer;
  try {
    viewer = await fetchViewer(token);
  } catch (e) {
    const status = e instanceof AniListError && e.status < 500 ? 401 : 502;
    return Response.json({ error: "Token inválido no AniList" }, { status });
  }

  // Sem banco configurado ainda: o login funciona, só não salva.
  if (!process.env.DATABASE_URL) {
    return Response.json({ user: viewer, saved: false });
  }

  const avatarUrl = viewer.avatar?.large ?? viewer.avatar?.medium ?? null;
  const now = new Date();
  await getDb()
    .insert(users)
    .values({ anilistId: viewer.id, name: viewer.name, avatarUrl, lastLoginAt: now })
    .onConflictDoUpdate({
      target: users.anilistId,
      set: { name: viewer.name, avatarUrl, lastLoginAt: now },
    });

  return Response.json({ user: viewer, saved: true });
}
