// Acesso ao banco das listas personalizadas. Use só nas rotas de API (+api.ts).
// Toda função recebe o id do usuário (vindo do token) e confere se a lista é dele.
import { and, asc, count, desc, eq, inArray, max, sql } from "drizzle-orm";

import { getDb } from "@/db/client";
import { customListItems, customLists, users } from "@/db/schema";
import type { Viewer } from "@/lib/anilist/client";

import { LIMITS, type CustomList, type CustomListSummary, type ListInput, type NewItemInput } from "./model";

export class BadRequest extends Error {}
export class NotFound extends Error {}

// ---------------------------------------------------------------------------
// Validação do corpo das requisições
// ---------------------------------------------------------------------------

function cleanText(value: unknown, maxLen: number, field: string, required: boolean): string | null {
  if (value == null || value === "") {
    if (required) throw new BadRequest(`${field} é obrigatório`);
    return null;
  }
  if (typeof value !== "string") throw new BadRequest(`${field} inválido`);
  const text = value.trim();
  if (!text) {
    if (required) throw new BadRequest(`${field} é obrigatório`);
    return null;
  }
  if (text.length > maxLen) throw new BadRequest(`${field} pode ter até ${maxLen} caracteres`);
  return text;
}

export function parseListInput(body: unknown): ListInput {
  const b = (body ?? {}) as Record<string, unknown>;
  return {
    name: cleanText(b.name, LIMITS.name, "Nome", true)!,
    description: cleanText(b.description, LIMITS.description, "Descrição", false),
    isRanked: b.isRanked === true,
  };
}

export function parseNewItem(body: unknown): NewItemInput {
  const b = (body ?? {}) as Record<string, unknown>;
  const id = Number(b.anilistMediaId);
  if (!Number.isInteger(id) || id <= 0) throw new BadRequest("Anime inválido");
  const year = b.seasonYear == null ? null : Number(b.seasonYear);
  const str = (v: unknown, len: number) => (typeof v === "string" && v ? v.slice(0, len) : null);
  return {
    anilistMediaId: id,
    title: cleanText(b.title, 300, "Título", true)!,
    coverUrl: str(b.coverUrl, 500),
    coverColor: str(b.coverColor, 20),
    format: str(b.format, 20),
    seasonYear: year != null && Number.isInteger(year) ? year : null,
  };
}

export function parseNote(body: unknown): string | null {
  return cleanText((body as Record<string, unknown> | null)?.note, LIMITS.note, "Comentário", false);
}

export function parseOrder(body: unknown): string[] {
  const ids = (body as Record<string, unknown> | null)?.itemIds;
  if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) throw new BadRequest("Ordem inválida");
  if (new Set(ids).size !== ids.length) throw new BadRequest("Ordem com itens repetidos");
  return ids as string[];
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function parseId(raw: string | undefined): string {
  if (!raw || !UUID_RE.test(raw)) throw new NotFound("Lista não encontrada");
  return raw;
}

// ---------------------------------------------------------------------------
// Consultas
// ---------------------------------------------------------------------------

async function ensureUser(user: Viewer) {
  await getDb()
    .insert(users)
    .values({ anilistId: user.id, name: user.name, avatarUrl: user.avatar?.large ?? user.avatar?.medium ?? null })
    .onConflictDoNothing();
}

/** Confere que a lista existe e é do usuário. */
async function requireOwnList(userId: number, listId: string) {
  const [list] = await getDb()
    .select()
    .from(customLists)
    .where(and(eq(customLists.id, listId), eq(customLists.ownerId, userId)));
  if (!list) throw new NotFound("Lista não encontrada");
  return list;
}

async function touch(listId: string) {
  await getDb().update(customLists).set({ updatedAt: new Date() }).where(eq(customLists.id, listId));
}

export async function listLists(userId: number): Promise<CustomListSummary[]> {
  const db = getDb();
  const lists = await db
    .select()
    .from(customLists)
    .where(eq(customLists.ownerId, userId))
    .orderBy(desc(customLists.updatedAt));
  if (!lists.length) return [];

  const ids = lists.map((l) => l.id);
  const items = await db
    .select({
      listId: customListItems.listId,
      position: customListItems.position,
      title: customListItems.title,
      coverUrl: customListItems.coverUrl,
      coverColor: customListItems.coverColor,
    })
    .from(customListItems)
    .where(inArray(customListItems.listId, ids))
    .orderBy(asc(customListItems.listId), asc(customListItems.position));

  const byList = new Map<string, typeof items>();
  for (const it of items) {
    const arr = byList.get(it.listId) ?? [];
    arr.push(it);
    byList.set(it.listId, arr);
  }

  return lists.map((l) => {
    const its = byList.get(l.id) ?? [];
    return {
      id: l.id,
      name: l.name,
      description: l.description,
      isRanked: l.isRanked,
      itemCount: its.length,
      covers: its.slice(0, 4).map((i) => ({ url: i.coverUrl, color: i.coverColor, title: i.title })),
      updatedAt: l.updatedAt.toISOString(),
    };
  });
}

export async function getList(userId: number, listId: string): Promise<CustomList> {
  const list = await requireOwnList(userId, listId);
  const items = await getDb()
    .select()
    .from(customListItems)
    .where(eq(customListItems.listId, listId))
    .orderBy(asc(customListItems.position));
  return {
    id: list.id,
    name: list.name,
    description: list.description,
    isRanked: list.isRanked,
    items: items.map((i) => ({
      id: i.id,
      anilistMediaId: i.anilistMediaId,
      position: i.position,
      note: i.note,
      title: i.title,
      coverUrl: i.coverUrl,
      coverColor: i.coverColor,
      format: i.format,
      seasonYear: i.seasonYear,
    })),
  };
}

export async function createList(user: Viewer, input: ListInput): Promise<{ id: string }> {
  await ensureUser(user);
  const db = getDb();
  const [{ total }] = await db.select({ total: count() }).from(customLists).where(eq(customLists.ownerId, user.id));
  if (total >= LIMITS.listsPerUser) throw new BadRequest(`Você chegou ao limite de ${LIMITS.listsPerUser} listas`);
  const [row] = await db
    .insert(customLists)
    .values({ ownerId: user.id, ...input })
    .returning({ id: customLists.id });
  return row;
}

export async function updateList(userId: number, listId: string, input: ListInput) {
  await requireOwnList(userId, listId);
  await getDb()
    .update(customLists)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(customLists.id, listId));
}

export async function deleteList(userId: number, listId: string) {
  await requireOwnList(userId, listId);
  await getDb().delete(customLists).where(eq(customLists.id, listId));
}

export async function addItem(userId: number, listId: string, input: NewItemInput): Promise<CustomList> {
  await requireOwnList(userId, listId);
  const db = getDb();
  const [{ total, last }] = await db
    .select({ total: count(), last: max(customListItems.position) })
    .from(customListItems)
    .where(eq(customListItems.listId, listId));
  if (total >= LIMITS.itemsPerList) throw new BadRequest(`A lista chegou ao limite de ${LIMITS.itemsPerList} animes`);

  await db
    .insert(customListItems)
    .values({ listId, ...input, position: (last ?? -1) + 1 })
    // Já está na lista: só atualiza a cópia do título e da capa.
    .onConflictDoUpdate({
      target: [customListItems.listId, customListItems.anilistMediaId],
      set: { title: input.title, coverUrl: input.coverUrl, coverColor: input.coverColor },
    });
  await touch(listId);
  return getList(userId, listId);
}

export async function updateItemNote(userId: number, listId: string, itemId: string, note: string | null) {
  await requireOwnList(userId, listId);
  const rows = await getDb()
    .update(customListItems)
    .set({ note })
    .where(and(eq(customListItems.id, itemId), eq(customListItems.listId, listId)))
    .returning({ id: customListItems.id });
  if (!rows.length) throw new NotFound("Item não encontrado");
  await touch(listId);
}

export async function removeItem(userId: number, listId: string, itemId: string) {
  await requireOwnList(userId, listId);
  await getDb()
    .delete(customListItems)
    .where(and(eq(customListItems.id, itemId), eq(customListItems.listId, listId)));
  await touch(listId);
}

/** Grava a nova ordem. A lista recebida precisa ter exatamente os itens da lista. */
export async function reorderItems(userId: number, listId: string, itemIds: string[]) {
  await requireOwnList(userId, listId);
  const db = getDb();
  const current = await db
    .select({ id: customListItems.id })
    .from(customListItems)
    .where(eq(customListItems.listId, listId));
  const known = new Set(current.map((c) => c.id));
  if (itemIds.length !== known.size || itemIds.some((id) => !known.has(id))) {
    throw new BadRequest("A lista mudou. Abra de novo e tente outra vez.");
  }
  if (!itemIds.length) return;
  // Uma única consulta para todas as posições.
  const values = sql.join(
    itemIds.map((id, position) => sql`(${id}::uuid, ${position}::int)`),
    sql`, `,
  );
  await db.execute(sql`
    update custom_list_items as c set position = v.pos
    from (values ${values}) as v(id, pos)
    where c.id = v.id and c.list_id = ${listId}
  `);
  await touch(listId);
}
