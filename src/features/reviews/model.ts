// Tipos e regras das resenhas, usados no app e nas rotas de API.

export type TargetType = "anime" | "saga" | "arc";
export type ReviewStatus = "draft" | "published";

/** Alvo da resenha: o anime inteiro, ou uma saga ou um arco dele. */
export type ReviewTarget = { type: "anime" } | { type: "arc" | "saga"; id: string; name?: string };

export const CRITERIA = [
  { key: "story", label: "História" },
  { key: "characters", label: "Personagens" },
  { key: "animation", label: "Animação" },
  { key: "music", label: "Trilha" },
  { key: "pacing", label: "Ritmo" },
] as const;

export type CriterionKey = (typeof CRITERIA)[number]["key"];
export type Criteria = Partial<Record<CriterionKey, number>>;

export type Review = {
  id: string;
  mediaId: number;
  targetType: TargetType;
  arcId: string | null;
  sagaId: string | null;
  targetName: string | null;
  mediaTitle: string;
  mediaCoverUrl: string | null;
  title: string | null;
  body: string;
  score: number | null;
  criteria: Criteria | null;
  hasSpoilers: boolean;
  status: ReviewStatus;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
};

/** O que o editor manda para salvar. */
export type ReviewDraft = {
  mediaId: number;
  target: ReviewTarget;
  mediaTitle: string;
  mediaCoverUrl: string | null;
  title: string | null;
  body: string;
  score: number | null;
  criteria: Criteria | null;
  hasSpoilers: boolean;
  status: ReviewStatus;
};

export const MAX_SCORE = 10;
export const SCORE_STEP = 0.5;
export const TITLE_MAX = 140;
export const BODY_MAX = 50_000;

export function isValidScore(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= MAX_SCORE && Math.round(v * 2) === v * 2;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function isUuid(v: unknown): v is string {
  return typeof v === "string" && UUID_RE.test(v);
}

export function formatScore(score: number | null | undefined): string {
  if (score == null) return "—";
  return Number.isInteger(score) ? String(score) : score.toFixed(1);
}

/** Média das notas por critério, como sugestão para a nota geral. */
export function criteriaAverage(criteria: Criteria | null | undefined): number | null {
  const values = Object.values(criteria ?? {}).filter((v): v is number => typeof v === "number");
  if (!values.length) return null;
  const avg = values.reduce((a, b) => a + b, 0) / values.length;
  return Math.round(avg * 2) / 2;
}

export function wordCount(text: string): number {
  const words = text
    .replace(/\|\||\*\*|[*_>#-]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return words.length;
}

export function targetLabel(r: Pick<Review, "targetType" | "targetName" | "arcId" | "sagaId">): string | null {
  if (r.targetType === "anime") return null;
  const kind = r.targetType === "arc" ? "Arco" : "Saga";
  const gone = r.targetType === "arc" ? !r.arcId : !r.sagaId;
  return `${kind}: ${r.targetName ?? "sem nome"}${gone ? " (removido)" : ""}`;
}

export function formatDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}
