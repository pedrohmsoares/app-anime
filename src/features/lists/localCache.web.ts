// Guarda a última versão das listas no aparelho, para a tela abrir na hora.
// Versão web: usa o localStorage do navegador (o expo-sqlite na web exige WebAssembly).

import type { ListsData } from "./api";

const VERSION = 1;
const keyFor = (userId: number) => `lists:v${VERSION}:${userId}`;

export type CachedLists = ListsData & { syncedAt: number };

function storage(): Storage | null {
  return typeof globalThis.localStorage === "undefined" ? null : globalThis.localStorage;
}

export function readCachedLists(userId: number): CachedLists | null {
  try {
    const raw = storage()?.getItem(keyFor(userId));
    return raw ? (JSON.parse(raw) as CachedLists) : null;
  } catch {
    return null;
  }
}

export function writeCachedLists(userId: number, data: CachedLists): void {
  try {
    storage()?.setItem(keyFor(userId), JSON.stringify(data));
  } catch {
    // Sem espaço ou sem armazenamento: a tela só perde a abertura instantânea.
  }
}
