import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { useSession } from "@/features/auth/session";

import { fetchArcMap, fetchMediaProgress, saveArcScore } from "./api";
import { mediaOrder, type ArcMap, type ArcScores, type MediaInfo } from "./model";

type State = {
  loading: boolean;
  error: string | null;
  map: ArcMap | null;
  scores: ArcScores;
  media: Record<number, MediaInfo>;
  progress: Record<number, number>;
};

const EMPTY: State = { loading: true, error: null, map: null, scores: {}, media: {}, progress: {} };

/** Mapa de arcos do anime, episódios lançados e o seu progresso. Recarrega ao voltar para a tela. */
export function useArcMap(mediaId: number) {
  const { token, viewer } = useSession();
  const [state, setState] = useState<State>(EMPTY);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    if (!token || !viewer) return;
    const id = ++requestId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const { map, scores } = await fetchArcMap(token, mediaId);
      const ids = map ? mediaOrder(map) : [mediaId];
      if (!ids.includes(mediaId)) ids.push(mediaId);
      const { media, progress } = await fetchMediaProgress(token, viewer.id, ids);
      if (id === requestId.current) setState({ loading: false, error: null, map, scores, media, progress });
    } catch (e) {
      if (id === requestId.current) {
        setState((s) => ({ ...s, loading: false, error: e instanceof Error ? e.message : "Não foi possível carregar." }));
      }
    }
  }, [token, viewer, mediaId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  /** Muda a nota na hora e grava em segundo plano; volta atrás se falhar. */
  const setScore = useCallback(
    async (target: { arcId: string } | { sagaId: string }, score: number | null) => {
      if (!token) return;
      const key = "arcId" in target ? target.arcId : target.sagaId;
      const previous = state.scores[key];
      setState((s) => {
        const scores = { ...s.scores };
        if (score == null) delete scores[key];
        else scores[key] = score;
        return { ...s, scores };
      });
      try {
        await saveArcScore(token, target, score);
      } catch (e) {
        setState((s) => {
          const scores = { ...s.scores };
          if (previous == null) delete scores[key];
          else scores[key] = previous;
          return { ...s, scores, error: e instanceof Error ? e.message : "Não foi possível salvar a nota." };
        });
      }
    },
    [token, state.scores],
  );

  return { ...state, reload: load, setScore };
}
