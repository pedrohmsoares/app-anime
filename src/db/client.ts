// Cliente do banco. Use só em código de servidor (rotas +api.ts),
// nunca em telas, para a DATABASE_URL não ir parar no app.
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

import * as schema from "./schema";

export function getDb() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL não configurada (veja .env.example)");
  return drizzle(neon(url), { schema });
}
