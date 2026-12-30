// Visão de todos os mapas de arcos do usuário: onde ele está em cada anime.
// Usado no banner "Continuar assistindo" da Início e na tela Arcos.
import { useFocusEffect } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";

import { useSession } from "@/features/auth/session";

import { fetchAllArcMaps, fetchMediaProgressAll } from "./api";
import {
  arcProgress,
  buildTimeline,
  currentPosition,
  mediaOrder,
  sortArcs,
  type Arc,
  type ArcMap,
  type ArcScores,
  type MediaInfo,
} from "./model";

type State = {
  loading: boolean;
  error: string | null;
  maps: { map: ArcMap; scores: ArcScores }[];
  media: Record<number, MediaInfo>;
  progress: Record<number, number>;
};

export type ArcSummary = {
  map: ArcMap;
  /** Arco em que você está. null = está num trecho de filler ou terminou tudo. */
  current: { arc: Arc; watched: number; total: number | null; sagaName: string | null; range: string } | null;
  inFiller: boolean;
  finished: boolean;
  previous: { arc: Arc; score: number | null; range: string } | null;
  next: { arc: Arc; score: number | null; range: string } | null;
};

/** Faixa do arco no anime principal do mapa (ou na primeira temporada em que ele aparece). */
function arcRange(map: ArcMap, arc: Arc): string {
  const segs = arc.segments.filter((s) => s.mediaId === map.mediaId);
  const use = segs.length ? segs : arc.segments.slice(0, 1);
  if (!use.length) return "";
  const start = Math.min(...use.map((s) => s.start));
  const end = use.some((s) => s.end == null) ? null : Math.max(...use.map((s) => s.end as number));
  return end == null ? `EP ${start} em diante` : start === end ? `EP ${start}` : `EP ${start}–${end}`;
}

export function summarize(
  map: ArcMap,
  scores: ArcScores,
  progress: Record<number, number | undefined>,
  media: Record<number, MediaInfo | undefined>,
): ArcSummary {
  const arcs = sortArcs(map);
  const pos = currentPosition(map, buildTimeline(map, media), progress, media);
  const sagaName = (arc: Arc) => map.sagas.find((s) => s.id === arc.sagaId)?.name ?? null;
  const pack = (arc: Arc | undefined) =>
    arc ? { arc, score: scores[arc.id] ?? null, range: arcRange(map, arc) } : null;

  if (pos?.kind === "arc") {
    const i = arcs.findIndex((a) => a.id === pos.arc.id);
    return {
      map,
      current: { arc: pos.arc, watched: pos.watched, total: pos.total, sagaName: sagaName(pos.arc), range: arcRange(map, pos.arc) },
      inFiller: false,
      finished: false,
      previous: pack(arcs[i - 1]),
      next: pack(arcs[i + 1]),
    };
  }
  // Filler ou fim: o anterior é o último arco já terminado.
  const done = arcs.filter((a) => arcProgress(a, progress, media).state === "done");
  const last = done[done.length - 1];
  const nextArc = last ? arcs[arcs.indexOf(last) + 1] : arcs[0];
  return { map, current: null, inFiller: pos?.kind === "filler", finished: pos == null, previous: pack(last), next: pack(nextArc) };
}

const EMPTY: State = { loading: true, error: null, maps: [], media: {}, progress: {} };

/**
 * Lê todos os mapas e o progresso no AniList. `liveProgress` (das listas) tem prioridade,
 * para o banner andar na hora quando você aperta +1. enabled = false não faz nenhuma chamada.
 */
export function useArcOverview(liveProgress?: Record<number, number>, enabled = true) {
  const { token, viewer } = useSession();
  const [state, setState] = useState<State>(EMPTY);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (!token || !viewer || !enabled) return;
    const id = ++requestId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const { maps } = await fetchAllArcMaps(token);
      const ids = [...new Set(maps.flatMap((m) => mediaOrder(m.map)))];
      const { media, progress } = await fetchMediaProgressAll(token, viewer.id, ids);
      if (id === requestId.current) setState({ loading: false, error: null, maps, media, progress });
    } catch (e) {
      if (id === requestId.current) {
        setState((s) => ({ ...s, loading: false, error: e instanceof Error ? e.message : "Não foi possível carregar os arcos." }));
      }
    }
  }, [token, viewer, enabled]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const summaries = useMemo(() => {
    const progress = { ...state.progress, ...liveProgress };
    return state.maps.map(({ map, scores }) => summarize(map, scores, progress, state.media));
  }, [state.maps, state.media, state.progress, liveProgress]);

  /** Mapa que cobre este anime (o anime principal ou uma temporada que aparece nos arcos). */
  const forMedia = useCallback(
    (mediaId: number) => summaries.find((s) => mediaOrder(s.map).includes(mediaId)) ?? null,
    [summaries],
  );

  return { loading: state.loading, error: state.error, summaries, media: state.media, forMedia, reload: load };
}
