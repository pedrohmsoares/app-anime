// Modelo de sagas e arcos, usado no app e nas rotas de API.
// Tudo aqui é cálculo puro, sem rede: linha do tempo, filler, arco atual e validação.

export type ArcSegment = {
  id: string;
  /** Anime do AniList onde fica esta faixa (cada temporada é um anime no AniList). */
  mediaId: number;
  start: number;
  /** null = arco em andamento (vai até o último episódio lançado). */
  end: number | null;
};

export type Arc = {
  id: string;
  sagaId: string | null;
  name: string;
  synopsis: string | null;
  segments: ArcSegment[];
};

export type Saga = { id: string; name: string };

export type ArcMap = {
  id: string;
  /** Anime principal do mapa. */
  mediaId: number;
  title: string;
  sagas: Saga[];
  arcs: Arc[];
};

/** Nota por id de arco ou saga (0 a 10, de meio em meio ponto). */
export type ArcScores = Record<string, number>;

/** O que o app sabe de cada anime do mapa. episodes = episódios lançados até agora, ou null se não souber. */
export type MediaInfo = { id: number; title: string; episodes: number | null };

export const SCORE_STEP = 0.5;
export const MAX_SCORE = 10;
export const NAME_MAX = 120;

export function isValidScore(score: number): boolean {
  return Number.isFinite(score) && score >= 0 && score <= MAX_SCORE && Number.isInteger(score / SCORE_STEP);
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (v: unknown): v is string => typeof v === "string" && UUID_RE.test(v);

/** UUID v4 gerado no aparelho, para itens novos do editor. */
export function newId(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/** Ordem dos animes no mapa: o principal primeiro, depois na ordem em que aparecem nos arcos. */
export function mediaOrder(map: Pick<ArcMap, "mediaId" | "arcs">): number[] {
  const order = [map.mediaId];
  for (const arc of map.arcs) {
    for (const s of arc.segments) if (!order.includes(s.mediaId)) order.push(s.mediaId);
  }
  return order;
}

/** Ordena os arcos pela posição na obra (anime, depois episódio inicial). O editor usa ao salvar. */
export function sortArcs(map: Pick<ArcMap, "mediaId" | "arcs">, order = mediaOrder(map)): Arc[] {
  const firstPos = (arc: Arc) => {
    let best = Number.POSITIVE_INFINITY;
    for (const s of arc.segments) {
      const rank = order.indexOf(s.mediaId);
      best = Math.min(best, (rank < 0 ? order.length : rank) * 1e7 + s.start);
    }
    return best;
  };
  return sortByKey(map.arcs, firstPos);
}

function sortByKey(arcs: Arc[], key: (a: Arc) => number): Arc[] {
  return arcs
    .map((a, i) => ({ a, i, k: key(a) }))
    .sort((x, y) => x.k - y.k || x.i - y.i)
    .map((x) => x.a);
}

/** Ordena as sagas pelo primeiro arco de cada uma; sagas vazias vão para o fim. */
export function sortSagas(sagas: Saga[], sortedArcs: Arc[]): Saga[] {
  const first = (id: string) => {
    const i = sortedArcs.findIndex((a) => a.sagaId === id);
    return i < 0 ? Number.POSITIVE_INFINITY : i;
  };
  return sagas
    .map((s, i) => ({ s, i, k: first(s.id) }))
    .sort((x, y) => x.k - y.k || x.i - y.i)
    .map((x) => x.s);
}

// ---------------------------------------------------------------------------
// Linha do tempo
// ---------------------------------------------------------------------------

export type TimelineBlock = {
  key: string;
  kind: "arc" | "filler";
  /** Para arcos. */
  arcId?: string;
  mediaId: number;
  start: number;
  /** null = sem fim conhecido. */
  end: number | null;
};

/**
 * Monta a linha do tempo de cada anime: os trechos dos arcos em ordem de episódio e,
 * entre eles (e depois do último), os episódios que não estão em nenhum arco, como filler.
 */
export function buildTimeline(map: ArcMap, media: Record<number, MediaInfo | undefined>): TimelineBlock[] {
  const blocks: TimelineBlock[] = [];
  for (const mediaId of mediaOrder(map)) {
    const segs = map.arcs
      .flatMap((arc) => arc.segments.filter((s) => s.mediaId === mediaId).map((s) => ({ arc, s })))
      .sort((a, b) => a.s.start - b.s.start);
    const aired = media[mediaId]?.episodes ?? null;
    let cursor = 1;
    for (const { arc, s } of segs) {
      if (s.start > cursor) {
        blocks.push({ key: `f-${mediaId}-${cursor}`, kind: "filler", mediaId, start: cursor, end: s.start - 1 });
      }
      blocks.push({ key: `a-${s.id}`, kind: "arc", arcId: arc.id, mediaId, start: s.start, end: s.end ?? aired });
      cursor = Math.max(cursor, (s.end ?? Number.POSITIVE_INFINITY) + 1);
    }
    if (aired != null && cursor <= aired) {
      blocks.push({ key: `f-${mediaId}-${cursor}`, kind: "filler", mediaId, start: cursor, end: aired });
    }
  }
  return blocks;
}

export const blockLength = (b: { start: number; end: number | null }) =>
  b.end == null ? null : Math.max(b.end - b.start + 1, 0);

function watchedIn(b: { start: number; end: number | null }, progress: number): number {
  const len = blockLength(b) ?? Number.POSITIVE_INFINITY;
  return Math.max(0, Math.min(progress - b.start + 1, len));
}

export type ArcProgress = { watched: number; total: number | null; state: "todo" | "watching" | "done" };

/** Quantos episódios do arco você já viu, somando os trechos de todas as temporadas. */
export function arcProgress(
  arc: Arc,
  progress: Record<number, number | undefined>,
  media: Record<number, MediaInfo | undefined>,
): ArcProgress {
  let watched = 0;
  let total: number | null = 0;
  for (const s of arc.segments) {
    const b = { start: s.start, end: s.end ?? media[s.mediaId]?.episodes ?? null };
    watched += watchedIn(b, progress[s.mediaId] ?? 0);
    const len = blockLength(b);
    total = total == null || len == null ? null : total + len;
  }
  const state = watched === 0 ? "todo" : total != null && watched >= total ? "done" : "watching";
  return { watched, total, state };
}

export type CurrentPosition =
  | { kind: "arc"; arc: Arc; block: TimelineBlock; watched: number; total: number | null }
  | { kind: "filler"; block: TimelineBlock; watched: number; total: number | null }
  | null;

/** Onde você está: o primeiro trecho da linha do tempo que ainda não terminou. null = terminou tudo. */
export function currentPosition(
  map: ArcMap,
  timeline: TimelineBlock[],
  progress: Record<number, number | undefined>,
  media: Record<number, MediaInfo | undefined>,
): CurrentPosition {
  for (const b of timeline) {
    const len = blockLength(b);
    const seen = watchedIn(b, progress[b.mediaId] ?? 0);
    if (len != null && seen >= len) continue;
    if (b.kind === "filler") return { kind: "filler", block: b, watched: seen, total: len };
    const arc = map.arcs.find((a) => a.id === b.arcId);
    if (!arc) continue;
    const p = arcProgress(arc, progress, media);
    return { kind: "arc", arc, block: b, watched: p.watched, total: p.total };
  }
  return null;
}

/** Faixa de episódios de uma saga no anime principal (para o título "751–1085"). */
export function sagaRange(map: ArcMap, sagaId: string): { start: number; end: number | null } | null {
  let start = Number.POSITIVE_INFINITY;
  let end: number | null = 0;
  for (const arc of map.arcs) {
    if (arc.sagaId !== sagaId) continue;
    for (const s of arc.segments) {
      if (s.mediaId !== map.mediaId) continue;
      start = Math.min(start, s.start);
      end = end == null || s.end == null ? null : Math.max(end, s.end);
    }
  }
  return Number.isFinite(start) ? { start, end } : null;
}

export function formatRange(start: number, end: number | null): string {
  return end == null ? `${start}–…` : start === end ? `${start}` : `${start}–${end}`;
}

/** Média das notas dos arcos que têm nota. */
export function averageScore(map: ArcMap, scores: ArcScores): number | null {
  const values = map.arcs.map((a) => scores[a.id]).filter((v): v is number => typeof v === "number");
  if (!values.length) return null;
  return values.reduce((s, v) => s + v, 0) / values.length;
}

// ---------------------------------------------------------------------------
// Validação (no editor e no servidor)
// ---------------------------------------------------------------------------

export type MapDraft = Pick<ArcMap, "mediaId" | "title" | "sagas" | "arcs">;

/** Lista de problemas que impedem salvar. Vazia = tudo certo. */
export function validateMap(map: MapDraft): string[] {
  const errors: string[] = [];
  if (!map.title.trim()) errors.push("O mapa precisa de um título.");
  const sagaIds = new Set(map.sagas.map((s) => s.id));
  for (const saga of map.sagas) {
    if (!saga.name.trim()) errors.push("Toda saga precisa de um nome.");
  }
  for (const arc of map.arcs) {
    const label = arc.name.trim() || "Arco sem nome";
    if (!arc.name.trim()) errors.push("Todo arco precisa de um nome.");
    if (arc.sagaId && !sagaIds.has(arc.sagaId)) errors.push(`${label}: a saga não existe mais.`);
    if (!arc.segments.length) errors.push(`${label}: falta a faixa de episódios.`);
    for (const s of arc.segments) {
      if (!Number.isInteger(s.start) || s.start < 1) errors.push(`${label}: o episódio inicial precisa ser 1 ou mais.`);
      if (s.end != null && (!Number.isInteger(s.end) || s.end < s.start)) {
        errors.push(`${label}: o episódio final vem antes do inicial.`);
      }
    }
  }
  // Duas faixas no mesmo anime não podem se sobrepor.
  const byMedia = new Map<number, { name: string; start: number; end: number }[]>();
  for (const arc of map.arcs) {
    for (const s of arc.segments) {
      const list = byMedia.get(s.mediaId) ?? [];
      list.push({ name: arc.name.trim() || "Arco sem nome", start: s.start, end: s.end ?? Number.POSITIVE_INFINITY });
      byMedia.set(s.mediaId, list);
    }
  }
  for (const list of byMedia.values()) {
    list.sort((a, b) => a.start - b.start);
    for (let i = 1; i < list.length; i++) {
      if (list[i].start <= list[i - 1].end) {
        errors.push(`${list[i - 1].name} e ${list[i].name} usam os mesmos episódios.`);
      }
    }
  }
  return [...new Set(errors)];
}
