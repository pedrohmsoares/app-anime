// Chamadas do app para sagas e arcos: a API do próprio app (banco) e o AniList (episódios e progresso).
import { Platform } from "react-native";

import { anilistQuery } from "@/lib/anilist/client";

import type { Arc, ArcMap, ArcScores, MediaInfo, Saga } from "./model";

// Na web a API está no mesmo domínio. No celular, usa o site publicado.
const API_BASE =
  Platform.OS === "web" ? "" : (process.env.EXPO_PUBLIC_API_URL ?? "https://pedro-anime-tracker.vercel.app");

export class ArcsApiError extends Error {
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
  if (!res.ok || !json) throw new ArcsApiError(json?.error ?? `A API respondeu ${res.status}`, res.status);
  return json;
}

export type MapResponse = { map: ArcMap | null; scores: ArcScores };

export function fetchArcMap(token: string, mediaId: number) {
  return call<MapResponse>(token, `/api/arcs/${mediaId}`);
}

export type MapPayload = { title: string; sagas: Saga[]; arcs: Arc[] };

/** Grava o mapa inteiro. mediaId é o anime principal do mapa. */
export function saveArcMap(token: string, mediaId: number, payload: MapPayload) {
  return call<MapResponse>(token, `/api/arcs/${mediaId}`, { method: "PUT", body: JSON.stringify(payload) });
}

export function deleteArcMap(token: string, mediaId: number) {
  return call<{ ok: true }>(token, `/api/arcs/${mediaId}`, { method: "DELETE" });
}

export function saveArcScore(token: string, target: { arcId: string } | { sagaId: string }, score: number | null) {
  return call<{ ok: true }>(token, "/api/arc-scores", { method: "PUT", body: JSON.stringify({ ...target, score }) });
}

// ---------------------------------------------------------------------------
// AniList: episódios lançados de cada anime do mapa e o seu progresso neles.
// ---------------------------------------------------------------------------

const MEDIA_PROGRESS_QUERY = /* GraphQL */ `
  query ArcMedia($ids: [Int], $userId: Int) {
    media: Page(perPage: 50) {
      media(id_in: $ids, type: ANIME) {
        id
        title { userPreferred romaji english }
        episodes
        status
        nextAiringEpisode { episode }
      }
    }
    lists: Page(perPage: 50) {
      mediaList(userId: $userId, mediaId_in: $ids, type: ANIME) {
        mediaId
        progress
      }
    }
  }
`;

type MediaProgressResult = {
  media: {
    media: {
      id: number;
      title: { userPreferred: string | null; romaji: string | null; english: string | null };
      episodes: number | null;
      status: string | null;
      nextAiringEpisode: { episode: number } | null;
    }[];
  };
  lists: { mediaList: { mediaId: number; progress: number | null }[] };
};

export type MediaProgress = {
  media: Record<number, MediaInfo>;
  progress: Record<number, number>;
};

export async function fetchMediaProgress(token: string, userId: number, ids: number[]): Promise<MediaProgress> {
  if (!ids.length) return { media: {}, progress: {} };
  const data = await anilistQuery<MediaProgressResult>(MEDIA_PROGRESS_QUERY, { ids, userId }, token);
  const media: Record<number, MediaInfo> = {};
  for (const m of data.media.media) {
    // Em exibição: conta só o que já foi ao ar.
    const aired = m.nextAiringEpisode ? m.nextAiringEpisode.episode - 1 : m.episodes;
    media[m.id] = {
      id: m.id,
      title: m.title.userPreferred ?? m.title.romaji ?? m.title.english ?? "Sem título",
      episodes: aired ?? null,
    };
  }
  const progress: Record<number, number> = {};
  for (const e of data.lists.mediaList) progress[e.mediaId] = e.progress ?? 0;
  return { media, progress };
}

/** Todos os mapas do usuário (Início e tela Arcos). */
export function fetchAllArcMaps(token: string) {
  return call<{ maps: { map: ArcMap; scores: ArcScores }[] }>(token, "/api/arcs");
}

/** Igual a fetchMediaProgress, em lotes de 50 (limite de uma página do AniList). */
export async function fetchMediaProgressAll(token: string, userId: number, ids: number[]): Promise<MediaProgress> {
  const out: MediaProgress = { media: {}, progress: {} };
  for (let i = 0; i < ids.length; i += 50) {
    const part = await fetchMediaProgress(token, userId, ids.slice(i, i + 50));
    Object.assign(out.media, part.media);
    Object.assign(out.progress, part.progress);
  }
  return out;
}
