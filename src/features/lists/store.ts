// Estado das listas compartilhado pelo app (a página do anime também pode usar).
// A tela muda na hora e o AniList recebe a mudança logo depois. Toques seguidos
// no mesmo anime viram um envio só, porque a API aceita poucas chamadas por minuto.
import { useEffect, useSyncExternalStore } from "react";

import { useSession } from "@/features/auth/session";

import { fetchLists, saveEntry, type EntryPatch, type ListEntry, type ScoreFormat } from "./api";
import { readCachedLists, writeCachedLists } from "./localCache";

export type ListsState = {
  userId: number | null;
  entries: ListEntry[];
  scoreFormat: ScoreFormat;
  /** Quando a lista veio do AniList pela última vez. */
  syncedAt: number | null;
  loading: boolean;
  error: string | null;
  /** Aviso curto para a tela mostrar (ex.: falha ao salvar). */
  notice: { id: number; text: string; kind: "ok" | "error" } | null;
};

const EMPTY: ListsState = {
  userId: null,
  entries: [],
  scoreFormat: "POINT_10_DECIMAL",
  syncedAt: null,
  loading: false,
  error: null,
  notice: null,
};

/** Não busca de novo se a última leitura tiver menos de 1 minuto, a não ser que o usuário peça. */
const FRESH_MS = 60 * 1000;
/** Espera antes de enviar, para juntar toques seguidos. */
const SEND_DELAY_MS = 700;

let state: ListsState = EMPTY;
const listeners = new Set<() => void>();
let noticeId = 0;

function setState(next: Partial<ListsState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function persist() {
  if (state.userId && state.syncedAt) {
    writeCachedLists(state.userId, {
      entries: state.entries,
      scoreFormat: state.scoreFormat,
      syncedAt: state.syncedAt,
    });
  }
}

export function notify(text: string, kind: "ok" | "error" = "ok") {
  setState({ notice: { id: ++noticeId, text, kind } });
}

export function clearNotice(id: number) {
  if (state.notice?.id === id) setState({ notice: null });
}

let inFlight: Promise<void> | null = null;

export function loadLists(token: string, userId: number, force = false): Promise<void> {
  if (state.userId !== userId) {
    // Outro usuário (ou primeira vez): começa pelo que estiver guardado no aparelho.
    const cached = readCachedLists(userId);
    cancelPending();
    state = { ...EMPTY, userId, ...(cached ?? {}) };
    listeners.forEach((l) => l());
  }
  if (inFlight) return inFlight;
  if (!force && state.syncedAt && Date.now() - state.syncedAt < FRESH_MS) return Promise.resolve();

  setState({ loading: true, error: null });
  inFlight = fetchLists(token, userId)
    .then(
      (data) => {
        if (state.userId !== userId) return;
        // Mudanças ainda não enviadas continuam valendo por cima do que veio.
        const entries = data.entries.map((e) => {
          const p = pending.get(e.mediaId);
          return p ? { ...e, ...p.patch } : e;
        });
        setState({ entries, scoreFormat: data.scoreFormat, syncedAt: Date.now(), loading: false });
        persist();
      },
      (err: unknown) => {
        if (state.userId !== userId) return;
        setState({
          loading: false,
          error: err instanceof Error ? err.message : "Não foi possível carregar as listas.",
        });
      },
    )
    .finally(() => {
      inFlight = null;
    });
  return inFlight;
}

type Pending = {
  patch: EntryPatch;
  /** Como a entrada estava antes da primeira mudança não enviada, para desfazer se falhar. */
  before: ListEntry;
  timer: ReturnType<typeof setTimeout>;
  token: string;
  message?: string;
};

const pending = new Map<number, Pending>();

function cancelPending() {
  pending.forEach((p) => clearTimeout(p.timer));
  pending.clear();
}

function replaceEntry(mediaId: number, fn: (e: ListEntry) => ListEntry) {
  setState({ entries: state.entries.map((e) => (e.mediaId === mediaId ? fn(e) : e)) });
}

/**
 * Muda status, progresso ou nota. A tela atualiza na hora; o envio sai depois de um instante.
 * `message` é o aviso mostrado quando o AniList confirmar.
 */
export function updateEntry(token: string, mediaId: number, patch: EntryPatch, message?: string) {
  const current = state.entries.find((e) => e.mediaId === mediaId);
  if (!current) return;
  const prev = pending.get(mediaId);
  if (prev) clearTimeout(prev.timer);

  replaceEntry(mediaId, (e) => ({ ...e, ...patch }));
  const merged: Pending = {
    patch: { ...prev?.patch, ...patch },
    before: prev?.before ?? current,
    token,
    message: message ?? prev?.message,
    timer: setTimeout(() => void flush(mediaId), SEND_DELAY_MS),
  };
  pending.set(mediaId, merged);
}

async function flush(mediaId: number) {
  const job = pending.get(mediaId);
  if (!job) return;
  pending.delete(mediaId);
  const userId = state.userId;
  try {
    const saved = await saveEntry(job.token, mediaId, job.patch);
    if (state.userId !== userId) return;
    // Se o usuário mexeu de novo enquanto enviava, a mudança nova continua por cima.
    const newer = pending.get(mediaId)?.patch;
    replaceEntry(mediaId, (e) => ({ ...e, ...saved, ...newer, media: e.media }));
    state = { ...state, syncedAt: state.syncedAt ?? Date.now() };
    persist();
    if (job.message) notify(job.message);
  } catch (err) {
    if (state.userId !== userId) return;
    const newer = pending.get(mediaId);
    if (newer) {
      clearTimeout(newer.timer);
      pending.delete(mediaId);
    }
    replaceEntry(mediaId, () => job.before);
    const reason = err instanceof Error ? err.message : "erro desconhecido";
    notify(`Não salvou no AniList (${reason}). Voltei ao valor anterior.`, "error");
  }
}

/** Lê o estado das listas e carrega do AniList ao abrir. */
export function useLists() {
  const { token, viewer } = useSession();
  const snapshot = useSyncExternalStore(subscribe, () => state, () => state);
  const userId = viewer?.id ?? null;

  useEffect(() => {
    if (token && userId) void loadLists(token, userId);
  }, [token, userId]);

  const ready = snapshot.userId === userId ? snapshot : EMPTY;
  return {
    ...ready,
    refresh: () => (token && userId ? loadLists(token, userId, true) : Promise.resolve()),
    update: (mediaId: number, patch: EntryPatch, message?: string) => {
      if (token) updateEntry(token, mediaId, patch, message);
    },
  };
}
