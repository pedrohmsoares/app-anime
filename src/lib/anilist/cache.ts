// Cache simples em memória para respostas do AniList.
// O limite da API está em 30 requisições por minuto, então repetir uma busca
// ou reabrir um anime não deve gerar uma nova chamada.

type Entry<T> = { value?: T; promise?: Promise<T>; expiresAt: number };

const store = new Map<string, Entry<unknown>>();
const MAX_ENTRIES = 200;

/** Devolve o valor guardado na chave ou executa `load`, compartilhando chamadas em andamento. */
export function cached<T>(key: string, ttlMs: number, load: () => Promise<T>): Promise<T> {
  const now = Date.now();
  const hit = store.get(key) as Entry<T> | undefined;
  if (hit && hit.expiresAt > now) {
    if (hit.value !== undefined) return Promise.resolve(hit.value);
    if (hit.promise) return hit.promise;
  }

  const promise = load().then(
    (value) => {
      store.set(key, { value, expiresAt: Date.now() + ttlMs });
      return value;
    },
    (error: unknown) => {
      store.delete(key);
      throw error;
    },
  );
  store.set(key, { promise, expiresAt: now + ttlMs });

  if (store.size > MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest !== undefined) store.delete(oldest);
  }
  return promise;
}

/** Lê o valor já carregado, sem buscar. Útil para mostrar dados na hora. */
export function peekCached<T>(key: string): T | undefined {
  const hit = store.get(key) as Entry<T> | undefined;
  return hit && hit.expiresAt > Date.now() ? hit.value : undefined;
}
