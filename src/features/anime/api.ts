// Detalhes de um anime no AniList, para a Página do anime.
import { anilistQuery } from "@/lib/anilist/client";
import { cached, peekCached } from "@/lib/anilist/cache";
import type { AnimeSummary } from "@/features/search/api";

export type MediaStatus = "FINISHED" | "RELEASING" | "NOT_YET_RELEASED" | "CANCELLED" | "HIATUS";

export type AnimeRelation = {
  relationType: string;
  node: AnimeSummary & { type: "ANIME" | "MANGA" | null };
};

export type AnimeDetails = AnimeSummary & {
  coverImage: { extraLarge: string | null; large: string | null; medium: string | null; color: string | null } | null;
  bannerImage: string | null;
  status: MediaStatus | null;
  duration: number | null;
  averageScore: number | null;
  genres: string[];
  description: string | null;
  siteUrl: string | null;
  studios: { nodes: { name: string }[] } | null;
  relations: { edges: AnimeRelation[] } | null;
};

const DETAILS_QUERY = /* GraphQL */ `
  query AnimeDetails($id: Int) {
    Media(id: $id, type: ANIME) {
      id
      title { romaji english userPreferred }
      coverImage { extraLarge large medium color }
      bannerImage
      format
      status
      seasonYear
      episodes
      duration
      averageScore
      genres
      description(asHtml: false)
      siteUrl
      studios(isMain: true) { nodes { name } }
      relations {
        edges {
          relationType(version: 2)
          node {
            id
            type
            title { romaji english userPreferred }
            coverImage { large medium color }
            format
            seasonYear
            episodes
          }
        }
      }
    }
  }
`;

const DETAILS_TTL = 30 * 60 * 1000;
const key = (id: number) => `anime:${id}`;

export function fetchAnime(id: number): Promise<AnimeDetails> {
  return cached(key(id), DETAILS_TTL, async () => {
    const data = await anilistQuery<{ Media: AnimeDetails }>(DETAILS_QUERY, { id });
    return data.Media;
  });
}

export function peekAnime(id: number): AnimeDetails | undefined {
  return peekCached<AnimeDetails>(key(id));
}

const STATUS_LABELS: Record<MediaStatus, string> = {
  FINISHED: "finalizado",
  RELEASING: "em exibição",
  NOT_YET_RELEASED: "ainda não lançado",
  CANCELLED: "cancelado",
  HIATUS: "em hiato",
};

export function statusLabel(status: MediaStatus | null | undefined): string | null {
  return status ? STATUS_LABELS[status] : null;
}

const RELATION_LABELS: Record<string, string> = {
  PREQUEL: "Anterior",
  SEQUEL: "Sequência",
  PARENT: "Principal",
  SIDE_STORY: "História paralela",
  SPIN_OFF: "Spin-off",
  ALTERNATIVE: "Versão alternativa",
  SUMMARY: "Resumo",
  CHARACTER: "Personagem",
  OTHER: "Outro",
  COMPILATION: "Compilação",
  CONTAINS: "Contém",
  SOURCE: "Original",
  ADAPTATION: "Adaptação",
};

export function relationLabel(type: string): string {
  return RELATION_LABELS[type] ?? "Relacionado";
}

/** A sinopse do AniList vem com tags como <br> e <i>; aqui vira texto puro. */
export function plainDescription(text: string | null): string | null {
  if (!text) return null;
  return text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
