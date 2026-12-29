// Busca de animes no AniList (query Page + media).
import { anilistQuery } from "@/lib/anilist/client";
import { cached } from "@/lib/anilist/cache";

export type MediaFormat = "TV" | "TV_SHORT" | "MOVIE" | "SPECIAL" | "OVA" | "ONA" | "MUSIC";

export type AnimeSummary = {
  id: number;
  title: { romaji: string | null; english: string | null; userPreferred: string | null };
  coverImage: { large: string | null; medium: string | null; color: string | null } | null;
  format: MediaFormat | null;
  seasonYear: number | null;
  episodes: number | null;
};

const SUMMARY_FIELDS = /* GraphQL */ `
  id
  title { romaji english userPreferred }
  coverImage { large medium color }
  format
  seasonYear
  episodes
`;

const SEARCH_QUERY = /* GraphQL */ `
  query SearchAnime($search: String, $page: Int, $perPage: Int) {
    Page(page: $page, perPage: $perPage) {
      media(search: $search, type: ANIME, isAdult: false, sort: SEARCH_MATCH) {
        ${SUMMARY_FIELDS}
      }
    }
  }
`;

const TRENDING_QUERY = /* GraphQL */ `
  query TrendingAnime($page: Int, $perPage: Int) {
    Page(page: $page, perPage: $perPage) {
      media(type: ANIME, isAdult: false, sort: TRENDING_DESC) {
        ${SUMMARY_FIELDS}
      }
    }
  }
`;

type PageResult = { Page: { media: AnimeSummary[] } };

const PER_PAGE = 30;
const SEARCH_TTL = 10 * 60 * 1000;
const TRENDING_TTL = 30 * 60 * 1000;

export function searchAnime(search: string): Promise<AnimeSummary[]> {
  const term = search.trim();
  return cached(`search:${term.toLowerCase()}`, SEARCH_TTL, async () => {
    const data = await anilistQuery<PageResult>(SEARCH_QUERY, { search: term, page: 1, perPage: PER_PAGE });
    return data.Page.media;
  });
}

export function trendingAnime(): Promise<AnimeSummary[]> {
  return cached("trending", TRENDING_TTL, async () => {
    const data = await anilistQuery<PageResult>(TRENDING_QUERY, { page: 1, perPage: PER_PAGE });
    return data.Page.media;
  });
}

const FORMAT_LABELS: Record<MediaFormat, string> = {
  TV: "TV",
  TV_SHORT: "TV curta",
  MOVIE: "Filme",
  SPECIAL: "Especial",
  OVA: "OVA",
  ONA: "ONA",
  MUSIC: "Música",
};

export function formatLabel(format: MediaFormat | null | undefined): string | null {
  return format ? FORMAT_LABELS[format] : null;
}

export function displayTitle(title: AnimeSummary["title"]): string {
  return title.userPreferred ?? title.romaji ?? title.english ?? "Sem título";
}
