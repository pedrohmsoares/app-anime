// Acesso ao banco para resenhas. Use só nas rotas de API (+api.ts).
import { and, desc, eq, type SQL } from "drizzle-orm";

import { getDb } from "@/db/client";
import { arcMaps, arcs, reviews, sagas, users } from "@/db/schema";
import type { Viewer } from "@/lib/anilist/client";

import {
  BODY_MAX,
  CRITERIA,
  TITLE_MAX,
  isUuid,
  isValidScore,
  type Criteria,
  type Review,
  type ReviewDraft,
  type ReviewTarget,
} from "./model";

type Db = ReturnType<typeof getDb>;
type Row = typeof reviews.$inferSelect;

export class BadRequest extends Error {}
export class NotFound extends Error {}

/** Envolve uma rota: banco ausente, login, erros de validação e erros inesperados. */
export async function handle(run: () => Promise<Response>) {
  try {
    if (!process.env.DATABASE_URL) return Response.json({ error: "Banco não configurado" }, { status: 503 });
    return await run();
  } catch (e) {
    if (e instanceof Response) return e;
    if (e instanceof BadRequest) return Response.json({ error: e.message }, { status: 400 });
    if (e instanceof NotFound) return Response.json({ error: e.message }, { status: 404 });
    console.error(e);
    return Response.json({ error: "Erro ao acessar as resenhas" }, { status: 500 });
  }
}

function toReview(r: Row): Review {
  return {
    id: r.id,
    mediaId: r.anilistMediaId,
    targetType: r.targetType,
    arcId: r.arcId,
    sagaId: r.sagaId,
    targetName: r.targetName,
    mediaTitle: r.mediaTitle,
    mediaCoverUrl: r.mediaCoverUrl,
    title: r.title,
    body: r.body,
    score: r.score,
    criteria: (r.criteria as Criteria | null) ?? null,
    hasSpoilers: r.hasSpoilers,
    status: r.status,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt.toISOString(),
    publishedAt: r.publishedAt?.toISOString() ?? null,
  };
}

export function parseMediaId(raw: unknown) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new BadRequest("Anime inválido");
  return id;
}

export function parseTarget(type: unknown, id: unknown): ReviewTarget {
  if (type == null || type === "anime") return { type: "anime" };
  if ((type === "arc" || type === "saga") && isUuid(id)) return { type, id };
  throw new BadRequest("Alvo da resenha inválido");
}

function targetWhere(userId: number, mediaId: number, target: ReviewTarget): SQL {
  if (target.type === "arc") return and(eq(reviews.userId, userId), eq(reviews.arcId, target.id))!;
  if (target.type === "saga") return and(eq(reviews.userId, userId), eq(reviews.sagaId, target.id))!;
  return and(eq(reviews.userId, userId), eq(reviews.anilistMediaId, mediaId), eq(reviews.targetType, "anime"))!;
}

/** Suas resenhas, as mais recentes primeiro. Com mediaId, só as daquele anime (e dos arcos dele). */
export async function listReviews(userId: number, filter: { mediaId?: number; status?: "draft" | "published" }) {
  const conds: SQL[] = [eq(reviews.userId, userId)];
  if (filter.mediaId) conds.push(eq(reviews.anilistMediaId, filter.mediaId));
  if (filter.status) conds.push(eq(reviews.status, filter.status));
  const rows = await getDb()
    .select()
    .from(reviews)
    .where(and(...conds))
    .orderBy(desc(reviews.updatedAt))
    .limit(500);
  return rows.map(toReview);
}

export async function findReview(userId: number, mediaId: number, target: ReviewTarget) {
  const [row] = await getDb().select().from(reviews).where(targetWhere(userId, mediaId, target)).limit(1);
  return row ? toReview(row) : null;
}

export async function getReview(userId: number, id: string) {
  if (!isUuid(id)) throw new NotFound("Resenha não encontrada");
  const [row] = await getDb()
    .select()
    .from(reviews)
    .where(and(eq(reviews.id, id), eq(reviews.userId, userId)))
    .limit(1);
  if (!row) throw new NotFound("Resenha não encontrada");
  return toReview(row);
}

/** Lê e confere o corpo enviado pelo editor. */
export function parseDraft(body: unknown): ReviewDraft {
  if (!body || typeof body !== "object") throw new BadRequest("Corpo inválido");
  const b = body as Record<string, unknown>;
  const t = (b.target ?? {}) as Record<string, unknown>;

  if (typeof b.body !== "string") throw new BadRequest("Texto inválido");
  if (b.body.length > BODY_MAX) throw new BadRequest("Texto longo demais");
  if (typeof b.mediaTitle !== "string" || !b.mediaTitle.trim()) throw new BadRequest("Título do anime ausente");
  if (b.score != null && !isValidScore(b.score)) throw new BadRequest("Nota inválida");
  if (b.status !== "draft" && b.status !== "published") throw new BadRequest("Status inválido");

  let criteria: Criteria | null = null;
  if (b.criteria != null) {
    if (typeof b.criteria !== "object") throw new BadRequest("Critérios inválidos");
    criteria = {};
    for (const { key } of CRITERIA) {
      const v = (b.criteria as Record<string, unknown>)[key];
      if (v == null) continue;
      if (!isValidScore(v)) throw new BadRequest("Nota de critério inválida");
      criteria[key] = v;
    }
    if (!Object.keys(criteria).length) criteria = null;
  }

  const title = typeof b.title === "string" && b.title.trim() ? b.title.trim().slice(0, TITLE_MAX) : null;
  const cover = typeof b.mediaCoverUrl === "string" && /^https:\/\//.test(b.mediaCoverUrl) ? b.mediaCoverUrl : null;

  return {
    mediaId: parseMediaId(b.mediaId),
    target: parseTarget(t.type, t.id),
    mediaTitle: b.mediaTitle.trim().slice(0, 300),
    mediaCoverUrl: cover,
    title,
    body: b.body,
    score: (b.score as number | null) ?? null,
    criteria,
    hasSpoilers: b.hasSpoilers === true,
    status: b.status,
  };
}

/** Confere que o arco ou a saga é de um mapa seu e devolve o nome atual. */
async function resolveTarget(db: Db, userId: number, target: ReviewTarget): Promise<string | null> {
  if (target.type === "anime") return null;
  const table = target.type === "arc" ? arcs : sagas;
  const [row] = await db
    .select({ name: table.name })
    .from(table)
    .innerJoin(arcMaps, eq(arcMaps.id, table.arcMapId))
    .where(and(eq(table.id, target.id), eq(arcMaps.ownerId, userId)))
    .limit(1);
  if (!row) throw new BadRequest(target.type === "arc" ? "Arco não encontrado" : "Saga não encontrada");
  return row.name;
}

async function ensureUser(db: Db, user: Viewer) {
  await db
    .insert(users)
    .values({ anilistId: user.id, name: user.name, avatarUrl: user.avatar?.large ?? user.avatar?.medium ?? null })
    .onConflictDoNothing();
}

function columns(draft: ReviewDraft, targetName: string | null, existing: Row | null) {
  const now = new Date();
  const publishing = draft.status === "published";
  return {
    title: draft.title,
    body: draft.body,
    score: draft.score,
    criteria: draft.criteria,
    hasSpoilers: draft.hasSpoilers,
    status: draft.status,
    mediaTitle: draft.mediaTitle,
    mediaCoverUrl: draft.mediaCoverUrl ?? existing?.mediaCoverUrl ?? null,
    targetName: targetName ?? existing?.targetName ?? null,
    updatedAt: now,
    // Primeira publicação fica registrada; voltar a rascunho apaga a data.
    publishedAt: publishing ? (existing?.publishedAt ?? now) : null,
  };
}

/** Cria a resenha do alvo, ou atualiza a que já existe (uma por anime, arco ou saga). */
export async function upsertReview(user: Viewer, draft: ReviewDraft) {
  const db = getDb();
  await ensureUser(db, user);
  const targetName = await resolveTarget(db, user.id, draft.target);

  const [existing] = await db.select().from(reviews).where(targetWhere(user.id, draft.mediaId, draft.target)).limit(1);
  if (existing) {
    const [row] = await db
      .update(reviews)
      .set(columns(draft, targetName, existing))
      .where(eq(reviews.id, existing.id))
      .returning();
    return toReview(row);
  }

  const [row] = await db
    .insert(reviews)
    .values({
      userId: user.id,
      anilistMediaId: draft.mediaId,
      targetType: draft.target.type,
      arcId: draft.target.type === "arc" ? draft.target.id : null,
      sagaId: draft.target.type === "saga" ? draft.target.id : null,
      ...columns(draft, targetName, null),
    })
    .returning();
  return toReview(row);
}

/** Atualiza uma resenha pelo id. O alvo não muda; só o conteúdo. */
export async function updateReview(user: Viewer, id: string, draft: ReviewDraft) {
  const db = getDb();
  if (!isUuid(id)) throw new NotFound("Resenha não encontrada");
  const [existing] = await db
    .select()
    .from(reviews)
    .where(and(eq(reviews.id, id), eq(reviews.userId, user.id)))
    .limit(1);
  if (!existing) throw new NotFound("Resenha não encontrada");
  const [row] = await db
    .update(reviews)
    .set(columns(draft, null, existing))
    .where(eq(reviews.id, id))
    .returning();
  return toReview(row);
}

export async function deleteReview(userId: number, id: string) {
  if (!isUuid(id)) throw new NotFound("Resenha não encontrada");
  const deleted = await getDb()
    .delete(reviews)
    .where(and(eq(reviews.id, id), eq(reviews.userId, userId)))
    .returning({ id: reviews.id });
  if (!deleted.length) throw new NotFound("Resenha não encontrada");
}
