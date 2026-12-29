// Textos e regras de exibição das listas.
import type { ListEntry, ListStatus, ScoreFormat } from "./api";

/** As 5 abas. REPEATING entra em Assistindo. */
export const TABS = [
  { status: "CURRENT", label: "Assistindo" },
  { status: "PLANNING", label: "Planejando" },
  { status: "COMPLETED", label: "Completo" },
  { status: "PAUSED", label: "Pausado" },
  { status: "DROPPED", label: "Dropped" },
] as const satisfies readonly { status: ListStatus; label: string }[];

export type TabStatus = (typeof TABS)[number]["status"];

export function tabOf(status: ListStatus): TabStatus {
  return status === "REPEATING" ? "CURRENT" : status;
}

export function statusLabel(status: ListStatus): string {
  if (status === "REPEATING") return "Reassistindo";
  return TABS.find((t) => t.status === status)?.label ?? status;
}

const FORMATS: Record<string, string> = {
  TV: "TV",
  TV_SHORT: "TV curta",
  MOVIE: "Filme",
  SPECIAL: "Especial",
  OVA: "OVA",
  ONA: "ONA",
  MUSIC: "Música",
};

/** "TV · ep 12 de 24", "TV · ep 1123 · em exibição", "TV · 26 episódios". */
export function entryMeta(entry: ListEntry): string {
  const format = entry.media.format ? (FORMATS[entry.media.format] ?? entry.media.format) : null;
  const total = entry.media.episodes;
  let eps: string;
  if (entry.status === "PLANNING") {
    eps = total ? `${total} ${total === 1 ? "episódio" : "episódios"}` : "episódios a definir";
  } else if (total) {
    eps = `ep ${entry.progress} de ${total}`;
  } else {
    eps = `ep ${entry.progress}${entry.media.status === "RELEASING" ? " · em exibição" : ""}`;
  }
  return format ? `${format} · ${eps}` : eps;
}

export type ScoreScale = { max: number; step: number; label: string };

export function scoreScale(format: ScoreFormat): ScoreScale {
  switch (format) {
    case "POINT_100":
      return { max: 100, step: 5, label: "0 a 100" };
    case "POINT_10":
      return { max: 10, step: 1, label: "0 a 10" };
    case "POINT_5":
      return { max: 5, step: 1, label: "0 a 5 estrelas" };
    case "POINT_3":
      return { max: 3, step: 1, label: "carinhas" };
    default:
      return { max: 10, step: 0.5, label: "0 a 10" };
  }
}

const SMILEYS = ["", "Não gostei", "Ok", "Gostei"];

export function formatScore(score: number, format: ScoreFormat): string {
  if (!score) return "sem nota";
  switch (format) {
    case "POINT_10_DECIMAL":
      return score.toFixed(1).replace(".", ",");
    case "POINT_5":
      return `${score} de 5`;
    case "POINT_3":
      return SMILEYS[Math.round(score)] ?? String(score);
    default:
      return String(Math.round(score));
  }
}

export function stepScore(score: number, format: ScoreFormat, direction: 1 | -1): number {
  const { max, step } = scoreScale(format);
  const next = Math.round((score + step * direction) * 10) / 10;
  return Math.min(max, Math.max(0, next));
}

/** "agora", "há 5 min", "há 2 h", "há 3 dias". */
export function syncedAgo(at: number | null, now = Date.now()): string {
  if (!at) return "nunca";
  const min = Math.floor((now - at) / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24);
  return `há ${d} ${d === 1 ? "dia" : "dias"}`;
}
