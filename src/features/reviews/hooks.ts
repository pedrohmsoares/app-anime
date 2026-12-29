// Hooks de leitura das resenhas. Recarregam quando a tela volta ao foco
// (por exemplo, ao voltar do editor).
import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

import { useSession } from "@/features/auth/session";

import { fetchReview, fetchReviews } from "./api";
import type { Review, ReviewStatus } from "./model";

type State<T> = { data: T; loading: boolean; error: string | null };

function useLoader<T>(initial: T, load: ((token: string) => Promise<T>) | null) {
  const { token } = useSession();
  const [state, setState] = useState<State<T>>({ data: initial, loading: true, error: null });
  const requestId = useRef(0);

  const run = useCallback(async () => {
    if (!token || !load) return;
    const id = ++requestId.current;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await load(token);
      if (id === requestId.current) setState({ data, loading: false, error: null });
    } catch (e) {
      if (id === requestId.current) {
        setState((s) => ({ ...s, loading: false, error: e instanceof Error ? e.message : "Não foi possível carregar." }));
      }
    }
  }, [token, load]);

  useFocusEffect(
    useCallback(() => {
      run();
    }, [run]),
  );

  return { ...state, reload: run };
}

/** Suas resenhas, com filtros opcionais. */
export function useReviews(filter: { mediaId?: number; status?: ReviewStatus } = {}) {
  const { mediaId, status } = filter;
  const load = useCallback((token: string) => fetchReviews(token, { mediaId, status }), [mediaId, status]);
  const { data, ...rest } = useLoader<Review[]>([], load);
  return { reviews: data, ...rest };
}

export function useReview(id: string | undefined) {
  const load = useCallback((token: string) => fetchReview(token, id!), [id]);
  const { data, ...rest } = useLoader<Review | null>(null, id ? load : null);
  return { review: data, ...rest };
}
