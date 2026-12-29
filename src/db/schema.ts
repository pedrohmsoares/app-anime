// Esquema do banco (Drizzle + Neon).
// As outras tabelas do plano entram com as features que as usam.
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/** Usuários que já entraram no app. A chave é o id do usuário no AniList. */
export const users = pgTable("users", {
  anilistId: integer("anilist_id").primaryKey(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }).notNull().defaultNow(),
});

// ---------------------------------------------------------------------------
// Sagas e arcos. A divisão (mapa, sagas, arcos, trechos) fica separada da
// experiência do usuário com cada arco (arc_entries). Episódios fora de
// qualquer trecho são tratados como filler pelo app, sem linha no banco.
// ---------------------------------------------------------------------------

/** Uma divisão de uma obra em sagas e arcos, ligada ao anime principal no AniList. */
export const arcMaps = pgTable(
  "arc_maps",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: integer("owner_id")
      .notNull()
      .references(() => users.anilistId, { onDelete: "cascade" }),
    anilistMediaId: integer("anilist_media_id").notNull(),
    title: text("title").notNull(),
    isPublic: boolean("is_public").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("arc_maps_owner_media_idx").on(t.ownerId, t.anilistMediaId)],
);

/** Agrupamento opcional de arcos. */
export const sagas = pgTable(
  "sagas",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    arcMapId: uuid("arc_map_id")
      .notNull()
      .references(() => arcMaps.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    position: integer("position").notNull(),
  },
  (t) => [index("sagas_map_idx").on(t.arcMapId)],
);

export const arcs = pgTable(
  "arcs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    arcMapId: uuid("arc_map_id")
      .notNull()
      .references(() => arcMaps.id, { onDelete: "cascade" }),
    sagaId: uuid("saga_id").references(() => sagas.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    position: integer("position").notNull(),
    synopsis: text("synopsis"),
  },
  (t) => [index("arcs_map_idx").on(t.arcMapId)],
);

/** Faixa de episódios de um arco em um anime do AniList. ep_end vazio = arco em andamento. */
export const arcSegments = pgTable(
  "arc_segments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    arcId: uuid("arc_id")
      .notNull()
      .references(() => arcs.id, { onDelete: "cascade" }),
    anilistMediaId: integer("anilist_media_id").notNull(),
    epStart: integer("ep_start").notNull(),
    epEnd: integer("ep_end"),
    position: integer("position").notNull().default(0),
  },
  (t) => [
    index("arc_segments_arc_idx").on(t.arcId),
    index("arc_segments_media_idx").on(t.anilistMediaId),
    check("arc_segments_range_chk", sql`${t.epStart} >= 1 and (${t.epEnd} is null or ${t.epEnd} >= ${t.epStart})`),
  ],
);

/** Sua relação com um arco ou uma saga: por enquanto, a nota (0 a 10, de meio em meio ponto). */
export const arcEntries = pgTable(
  "arc_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.anilistId, { onDelete: "cascade" }),
    arcId: uuid("arc_id").references(() => arcs.id, { onDelete: "cascade" }),
    sagaId: uuid("saga_id").references(() => sagas.id, { onDelete: "cascade" }),
    score: real("score"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("arc_entries_user_arc_idx").on(t.userId, t.arcId),
    uniqueIndex("arc_entries_user_saga_idx").on(t.userId, t.sagaId),
    check("arc_entries_target_chk", sql`(${t.arcId} is null) <> (${t.sagaId} is null)`),
    check("arc_entries_score_chk", sql`${t.score} is null or (${t.score} >= 0 and ${t.score} <= 10)`),
  ],
);

// ---------------------------------------------------------------------------
// Listas personalizadas (ex.: Top 10, Quero ver). Cada item guarda uma cópia
// leve do anime (título, capa, cor) para a lista abrir sem chamar o AniList.
// ---------------------------------------------------------------------------

export const customLists = pgTable(
  "custom_lists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: integer("owner_id")
      .notNull()
      .references(() => users.anilistId, { onDelete: "cascade" }),
    name: text("name").notNull(),
    description: text("description"),
    /** Ranqueada: a ordem importa e cada item mostra a posição (#1, #2...). */
    isRanked: boolean("is_ranked").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("custom_lists_owner_idx").on(t.ownerId)],
);

export const customListItems = pgTable(
  "custom_list_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    listId: uuid("list_id")
      .notNull()
      .references(() => customLists.id, { onDelete: "cascade" }),
    anilistMediaId: integer("anilist_media_id").notNull(),
    position: integer("position").notNull(),
    note: text("note"),
    title: text("title").notNull(),
    coverUrl: text("cover_url"),
    coverColor: text("cover_color"),
    format: text("format"),
    seasonYear: integer("season_year"),
    addedAt: timestamp("added_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("custom_list_items_list_media_idx").on(t.listId, t.anilistMediaId),
    index("custom_list_items_list_pos_idx").on(t.listId, t.position),
  ],
);
