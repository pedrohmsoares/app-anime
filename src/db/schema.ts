// Esquema do banco (Drizzle + Neon).
// As outras tabelas do plano (arc_maps, sagas, arcs, ...) entram com as features que as usam.
import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** Usuários que já entraram no app. A chave é o id do usuário no AniList. */
export const users = pgTable("users", {
  anilistId: integer("anilist_id").primaryKey(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }).notNull().defaultNow(),
});
