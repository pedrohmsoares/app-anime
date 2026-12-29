// Listas de status do AniList: leitura (MediaListCollection) e escrita (SaveMediaListEntry).
import { anilistQuery } from "@/lib/anilist/client";

/** Status do AniList. REPEATING (reassistindo) aparece dentro de Assistindo. */
export type ListStatus = "CURRENT" | "PLANNING" | "COMPLETED" | "PAUSED" | "DROPPED" | "REPEATING";

export type ScoreFormat = "POINT_100" | "POINT_10_DECIMAL" | "POINT_10" | "POINT_5" | "POINT_3";

export type ListMedia = {
  id: number;
  title: { romaji: string | null; english: string | null; userPreferred: string | null };
  coverImage: { large: string | null; medium: string | null; color: string | null } | null;
  format: string | null;
  episodes: number | null;
  status: string | null;
  nextAiringEpisode: { episode: number } | null;
};

export type ListEntry = {
  id: number;
  mediaId: number;
  status: ListStatus;
  progress: number;
  /** Nota no formato escolhido pelo usuário no AniList. 0 = sem nota. */
  score: number;
  updatedAt: number;
  media: ListMedia;
};

export type ListsData = { entries: ListEntry[]; scoreFormat: ScoreFormat };

const MEDIA_FIELDS = /* GraphQL */ `
  id
  title { romaji english userPreferred }
  coverImage { large medium color }
  format
  episodes
  status
  nextAiringEpisode { episode }
`;

const ENTRY_FIELDS = /* GraphQL */ `
  id
  mediaId
  status
  progress
  score
  updatedAt
`;

const LISTS_QUERY = /* GraphQL */ `
  query MyLists($userId: Int) {
    Viewer {
      mediaListOptions { scoreFormat }
    }
    MediaListCollection(userId: $userId, type: ANIME) {
      lists {
        isCustomList
        entries {
          ${ENTRY_FIELDS}
          media { ${MEDIA_FIELDS} }
        }
      }
    }
  }
`;

type ListsResult = {
  Viewer: { mediaListOptions: { scoreFormat: ScoreFormat | null } | null };
  MediaListCollection: {
    lists: { isCustomList: boolean; entries: ListEntry[] }[] | null;
  } | null;
};

/** Todas as listas de status do usuário numa chamada só. */
export async function fetchLists(token: string, userId: number): Promise<ListsData> {
  const data = await anilistQuery<ListsResult>(LISTS_QUERY, { userId }, token);
  const seen = new Set<number>();
  const entries: ListEntry[] = [];
  // Listas personalizadas repetem os mesmos animes; só as de status importam aqui.
  for (const list of data.MediaListCollection?.lists ?? []) {
    if (list.isCustomList) continue;
    for (const entry of list.entries) {
      if (seen.has(entry.mediaId)) continue;
      seen.add(entry.mediaId);
      entries.push(entry);
    }
  }
  return {
    entries,
    scoreFormat: data.Viewer.mediaListOptions?.scoreFormat ?? "POINT_10_DECIMAL",
  };
}

export type EntryPatch = Partial<Pick<ListEntry, "status" | "progress" | "score">>;

const SAVE_MUTATION = /* GraphQL */ `
  mutation SaveEntry($mediaId: Int, $status: MediaListStatus, $progress: Int, $score: Float) {
    SaveMediaListEntry(mediaId: $mediaId, status: $status, progress: $progress, score: $score) {
      ${ENTRY_FIELDS}
    }
  }
`;

/** Grava status, progresso e nota de um anime. Devolve a entrada como o AniList salvou. */
export async function saveEntry(
  token: string,
  mediaId: number,
  patch: EntryPatch,
): Promise<Omit<ListEntry, "media">> {
  const data = await anilistQuery<{ SaveMediaListEntry: Omit<ListEntry, "media"> }>(
    SAVE_MUTATION,
    { mediaId, ...patch },
    token,
  );
  return data.SaveMediaListEntry;
}

export function entryTitle(media: ListMedia): string {
  return media.title.userPreferred ?? media.title.romaji ?? media.title.english ?? "Sem título";
}
