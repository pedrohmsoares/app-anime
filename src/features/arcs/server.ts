// Acesso ao banco para sagas e arcos. Use só nas rotas de API (+api.ts).
import { and, eq, inArray, ne, notInArray } from "drizzle-orm";

import { getDb } from "@/db/client";
import { arcEntries, arcMaps, arcs, arcSegments, sagas, users } from "@/db/schema";
import type { Viewer } from "@/lib/anilist/client";

import {
  NAME_MAX,
  isUuid,
  isValidScore,
  validateMap,
  type Arc,
  type ArcMap,
  type ArcScores,
  type MapDraft,
  type Saga,
} from "./model";

type Db = ReturnType<typeof getDb>;

export class BadRequest extends Error {}

/** Mapa do usuário para este anime: o mapa cujo anime principal é ele, ou um que tenha trechos nele. */
export async function loadMapForMedia(userId: number, mediaId: number): Promise<{ map: ArcMap | null; scores: ArcScores }> {
  const db = getDb();
  let [row] = await db
    .select()
    .from(arcMaps)
    .where(and(eq(arcMaps.ownerId, userId), eq(arcMaps.anilistMediaId, mediaId)))
    .limit(1);
  if (!row) {
    const [viaSegment] = await db
      .select({ map: arcMaps })
      .from(arcSegments)
      .innerJoin(arcs, eq(arcs.id, arcSegments.arcId))
      .innerJoin(arcMaps, eq(arcMaps.id, arcs.arcMapId))
      .where(and(eq(arcMaps.ownerId, userId), eq(arcSegments.anilistMediaId, mediaId)))
      .limit(1);
    row = viaSegment?.map;
  }
  if (!row) return { map: null, scores: {} };
  return loadMap(db, userId, row);
}

/** Todos os mapas de arcos do usuário, com as notas. Usado na Início e na tela Arcos. */
export async function listMaps(userId: number): Promise<{ map: ArcMap; scores: ArcScores }[]> {
  const db = getDb();
  const rows = await db.select().from(arcMaps).where(eq(arcMaps.ownerId, userId));
  return Promise.all(rows.map((row) => loadMap(db, userId, row)));
}

async function loadMap(db: Db, userId: number, row: typeof arcMaps.$inferSelect) {
  const [sagaRows, arcRows] = await Promise.all([
    db.select().from(sagas).where(eq(sagas.arcMapId, row.id)).orderBy(sagas.position),
    db.select().from(arcs).where(eq(arcs.arcMapId, row.id)).orderBy(arcs.position),
  ]);
  const arcIds = arcRows.map((a) => a.id);
  const sagaIds = sagaRows.map((s) => s.id);
  const [segmentRows, entryRows] = await Promise.all([
    arcIds.length
      ? db.select().from(arcSegments).where(inArray(arcSegments.arcId, arcIds)).orderBy(arcSegments.position)
      : Promise.resolve([]),
    arcIds.length || sagaIds.length
      ? db
          .select()
          .from(arcEntries)
          .where(eq(arcEntries.userId, userId))
      : Promise.resolve([]),
  ]);

  const map: ArcMap = {
    id: row.id,
    mediaId: row.anilistMediaId,
    title: row.title,
    sagas: sagaRows.map((s) => ({ id: s.id, name: s.name })),
    arcs: arcRows.map((a) => ({
      id: a.id,
      sagaId: a.sagaId,
      name: a.name,
      synopsis: a.synopsis,
      segments: segmentRows
        .filter((s) => s.arcId === a.id)
        .map((s) => ({ id: s.id, mediaId: s.anilistMediaId, start: s.epStart, end: s.epEnd })),
    })),
  };

  const wanted = new Set([...arcIds, ...sagaIds]);
  const scores: ArcScores = {};
  for (const e of entryRows) {
    const target = e.arcId ?? e.sagaId;
    if (target && wanted.has(target) && e.score != null) scores[target] = e.score;
  }
  return { map, scores };
}

/** Lê e confere o corpo enviado pelo editor. */
export function parseDraft(body: unknown, mediaId: number): MapDraft {
  if (!body || typeof body !== "object") throw new BadRequest("Corpo inválido");
  const b = body as Record<string, unknown>;
  const text = (v: unknown, field: string) => {
    if (typeof v !== "string") throw new BadRequest(`${field} inválido`);
    return v.trim().slice(0, NAME_MAX);
  };
  const int = (v: unknown, field: string) => {
    if (typeof v !== "number" || !Number.isInteger(v) || v < 1 || v > 100000) throw new BadRequest(`${field} inválido`);
    return v;
  };
  if (!Array.isArray(b.sagas) || !Array.isArray(b.arcs)) throw new BadRequest("Sagas ou arcos ausentes");
  if (b.sagas.length > 200 || b.arcs.length > 1000) throw new BadRequest("Itens demais");

  const sagaList: Saga[] = b.sagas.map((raw: unknown) => {
    const s = raw as Record<string, unknown>;
    if (!isUuid(s?.id)) throw new BadRequest("Id de saga inválido");
    return { id: s.id, name: text(s.name, "Nome da saga") };
  });
  const arcList: Arc[] = b.arcs.map((raw: unknown) => {
    const a = raw as Record<string, unknown>;
    if (!isUuid(a?.id)) throw new BadRequest("Id de arco inválido");
    if (a.sagaId != null && !isUuid(a.sagaId)) throw new BadRequest("Saga do arco inválida");
    if (!Array.isArray(a.segments) || a.segments.length > 50) throw new BadRequest("Trechos inválidos");
    return {
      id: a.id,
      sagaId: (a.sagaId as string | null) ?? null,
      name: text(a.name, "Nome do arco"),
      synopsis: typeof a.synopsis === "string" && a.synopsis.trim() ? a.synopsis.trim().slice(0, 2000) : null,
      segments: a.segments.map((rawSeg: unknown) => {
        const s = rawSeg as Record<string, unknown>;
        return {
          id: isUuid(s?.id) ? s.id : "",
          mediaId: int(s?.mediaId, "Anime do trecho"),
          start: int(s?.start, "Episódio inicial"),
          end: s?.end == null ? null : int(s.end, "Episódio final"),
        };
      }),
    };
  });

  const draft: MapDraft = { mediaId, title: text(b.title, "Título"), sagas: sagaList, arcs: arcList };
  const errors = validateMap(draft);
  if (errors.length) throw new BadRequest(errors[0]);
  return draft;
}

async function ensureUser(db: Db, user: Viewer) {
  await db
    .insert(users)
    .values({ anilistId: user.id, name: user.name, avatarUrl: user.avatar?.large ?? user.avatar?.medium ?? null })
    .onConflictDoNothing();
}

/** Grava o mapa inteiro de uma vez. Itens que sumiram do editor são apagados (com as notas deles). */
export async function saveMap(user: Viewer, draft: MapDraft) {
  const db = getDb();
  await ensureUser(db, user);

  const [mapRow] = await db
    .insert(arcMaps)
    .values({ ownerId: user.id, anilistMediaId: draft.mediaId, title: draft.title })
    .onConflictDoUpdate({
      target: [arcMaps.ownerId, arcMaps.anilistMediaId],
      set: { title: draft.title, updatedAt: new Date() },
    })
    .returning();
  const mapId = mapRow.id;

  const sagaIds = draft.sagas.map((s) => s.id);
  const arcIds = draft.arcs.map((a) => a.id);

  // Um id que já pertence a outro mapa não pode ser reaproveitado aqui.
  const [foreignSagas, foreignArcs] = await Promise.all([
    sagaIds.length
      ? db.select({ id: sagas.id }).from(sagas).where(and(inArray(sagas.id, sagaIds), ne(sagas.arcMapId, mapId)))
      : Promise.resolve([]),
    arcIds.length
      ? db.select({ id: arcs.id }).from(arcs).where(and(inArray(arcs.id, arcIds), ne(arcs.arcMapId, mapId)))
      : Promise.resolve([]),
  ]);
  if (foreignSagas.length || foreignArcs.length) throw new BadRequest("Ids em conflito com outro mapa");

  const statements = [
    db
      .delete(arcs)
      .where(arcIds.length ? and(eq(arcs.arcMapId, mapId), notInArray(arcs.id, arcIds)) : eq(arcs.arcMapId, mapId)),
    db
      .delete(sagas)
      .where(sagaIds.length ? and(eq(sagas.arcMapId, mapId), notInArray(sagas.id, sagaIds)) : eq(sagas.arcMapId, mapId)),
    ...draft.sagas.map((s, position) =>
      db
        .insert(sagas)
        .values({ id: s.id, arcMapId: mapId, name: s.name, position })
        .onConflictDoUpdate({ target: sagas.id, set: { name: s.name, position } }),
    ),
    ...draft.arcs.map((a, position) =>
      db
        .insert(arcs)
        .values({ id: a.id, arcMapId: mapId, sagaId: a.sagaId, name: a.name, synopsis: a.synopsis, position })
        .onConflictDoUpdate({
          target: arcs.id,
          set: { sagaId: a.sagaId, name: a.name, synopsis: a.synopsis, position },
        }),
    ),
    ...(arcIds.length ? [db.delete(arcSegments).where(inArray(arcSegments.arcId, arcIds))] : []),
    ...(draft.arcs.some((a) => a.segments.length)
      ? [
          db.insert(arcSegments).values(
            draft.arcs.flatMap((a) =>
              a.segments.map((s, position) => ({
                arcId: a.id,
                anilistMediaId: s.mediaId,
                epStart: s.start,
                epEnd: s.end,
                position,
              })),
            ),
          ),
        ]
      : []),
  ];
  // batch = uma transação só: ou grava tudo, ou nada.
  await db.batch(statements as [(typeof statements)[number], ...(typeof statements)[number][]]);

  return loadMap(db, user.id, mapRow);
}

export async function deleteMap(userId: number, mediaId: number) {
  await getDb()
    .delete(arcMaps)
    .where(and(eq(arcMaps.ownerId, userId), eq(arcMaps.anilistMediaId, mediaId)));
}

/** Grava (ou apaga, com score null) a nota de um arco ou saga de um mapa do próprio usuário. */
export async function saveScore(user: Viewer, target: { arcId?: string; sagaId?: string }, score: number | null) {
  if (score != null && !isValidScore(score)) throw new BadRequest("Nota inválida");
  const db = getDb();
  const { arcId, sagaId } = target;
  if ((arcId ? 1 : 0) + (sagaId ? 1 : 0) !== 1) throw new BadRequest("Informe um arco ou uma saga");
  if ((arcId && !isUuid(arcId)) || (sagaId && !isUuid(sagaId))) throw new BadRequest("Id inválido");

  const owned = arcId
    ? await db
        .select({ id: arcs.id })
        .from(arcs)
        .innerJoin(arcMaps, eq(arcMaps.id, arcs.arcMapId))
        .where(and(eq(arcs.id, arcId), eq(arcMaps.ownerId, user.id)))
        .limit(1)
    : await db
        .select({ id: sagas.id })
        .from(sagas)
        .innerJoin(arcMaps, eq(arcMaps.id, sagas.arcMapId))
        .where(and(eq(sagas.id, sagaId!), eq(arcMaps.ownerId, user.id)))
        .limit(1);
  if (!owned.length) throw new BadRequest("Arco ou saga não encontrado");

  const where = and(eq(arcEntries.userId, user.id), arcId ? eq(arcEntries.arcId, arcId) : eq(arcEntries.sagaId, sagaId!));
  if (score == null) {
    await db.delete(arcEntries).where(where);
    return;
  }
  await ensureUser(db, user);
  await db
    .insert(arcEntries)
    .values({ userId: user.id, arcId: arcId ?? null, sagaId: sagaId ?? null, score })
    .onConflictDoUpdate({
      target: arcId ? [arcEntries.userId, arcEntries.arcId] : [arcEntries.userId, arcEntries.sagaId],
      set: { score, updatedAt: new Date() },
    });
}
