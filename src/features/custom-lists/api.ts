// Chamadas do app para a API das listas personalizadas (banco do próprio app).
import { Platform } from "react-native";

import type { CustomList, CustomListSummary, ListInput, NewItemInput } from "./model";

// Na web a API está no mesmo domínio. No celular, usa o site publicado.
const API_BASE =
  Platform.OS === "web" ? "" : (process.env.EXPO_PUBLIC_API_URL ?? "https://pedro-anime-tracker.vercel.app");

export class ListsApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

async function call<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
  const json = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !json) throw new ListsApiError(json?.error ?? `A API respondeu ${res.status}`, res.status);
  return json;
}

const send = (method: string, body?: unknown): RequestInit => ({
  method,
  body: body === undefined ? undefined : JSON.stringify(body),
});

export const listsApi = {
  all: (token: string) => call<{ lists: CustomListSummary[] }>(token, "/api/custom-lists").then((r) => r.lists),
  create: (token: string, input: ListInput) => call<{ id: string }>(token, "/api/custom-lists", send("POST", input)),
  get: (token: string, id: string) => call<CustomList>(token, `/api/custom-lists/${id}`),
  update: (token: string, id: string, input: ListInput) =>
    call<CustomList>(token, `/api/custom-lists/${id}`, send("PATCH", input)),
  remove: (token: string, id: string) => call<{ ok: true }>(token, `/api/custom-lists/${id}`, send("DELETE")),
  addItem: (token: string, id: string, item: NewItemInput) =>
    call<CustomList>(token, `/api/custom-lists/${id}/items`, send("POST", item)),
  reorder: (token: string, id: string, itemIds: string[]) =>
    call<CustomList>(token, `/api/custom-lists/${id}/items`, send("PUT", { itemIds })),
  setNote: (token: string, id: string, itemId: string, note: string | null) =>
    call<{ ok: true }>(token, `/api/custom-lists/${id}/items/${itemId}`, send("PATCH", { note })),
  removeItem: (token: string, id: string, itemId: string) =>
    call<{ ok: true }>(token, `/api/custom-lists/${id}/items/${itemId}`, send("DELETE")),
};

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : "Algo deu errado. Tente de novo.";
}
